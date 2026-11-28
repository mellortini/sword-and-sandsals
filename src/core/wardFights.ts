/**
 * The wards' bouts (#303, docs/SCENARIUSZ.md 5.4): the school's fighters fight in the leagues, AI against AI with the
 * combat core. Fought **automatically** (`autoWardBout`, the evening report) or **watched** (`?view=aifight&ward=<id>`)
 * with one order at a time: Press (the aggressor's AI), Hold back (the defender's) or Yield (gives the bout up at once,
 * lost, but no wound). A coward yields on his own when it hurts (`yieldsBelow`).
 *
 * Every day the rested wards (fatigue under `FIGHT_FATIGUE`, no heavy wound) fight one bout; the purse of a win waits
 * for Ledger Day (`weekWinnings`, then `LedgerContext.wardWinnings`). On each Ledger Day the week runs (`wardWeek`),
 * those whose loyalty ran out walk away, and the ludus's books are settled (`ledgerDay`). A ward's first win at each
 * rank is signed in the Book of Duels as the school's entry (`DuelBookState.school`), not the hero's.
 *
 * Safe ludus (default): a ward is never lost in a bout. Ironman (`LudusState.ironman`): a ward beaten to the sand may die,
 * less often with the chapel. Pure functions; the screen of the ludus is #302.
 */
import { chooseAction } from './ai';
import type { AiProfile } from './ai';
import { createCombat, performAction } from './combat';
import { ledgerDay, ludusOf, roomValue } from './ludus';
import type { LedgerReport, LudusState } from './ludus';
import { nextRandom } from './rng';
import { victoryGold } from './rewards';
import type { SavedCharacter } from './save';
import { deriveStats, resolveAttributes } from './stats';
import { storyOf } from './story';
import type { CombatState, EquipmentLoadout, FighterSetup } from './types';
import { afterWardBout, boardUnits, generateRecruit, leaving, showmenGold, wardSetup, wardWeek, wardsOf, yieldsBelow } from './wards';
import type { Ward } from './wards';
import { EQUIP_SLOTS } from '../rig/PaperRig';

export type WardOrder = 'press' | 'hold' | 'yield';
export const ORDER_PROFILE: Readonly<Record<Exclude<WardOrder, 'yield'>, AiProfile>> = { press: 'aggressor', hold: 'defender' };

/** a ward fights only while fatigue is under this */
export const FIGHT_FATIGUE = 50;
/** fatigue a day of rest takes off */
export const REST_PER_DAY = 10;
/** share of the hero's victory pay a ward's win brings the school */
export const WARD_PURSE_SHARE = 0.55;
/** chance a ward beaten to the sand dies in Ironman, before the chapel */
export const DEATH_CHANCE = 0.1;
/** turns before a bout is called a draw (lost for the ward, no wound) */
const MAX_TURNS = 400;

export const WARD_RANKS = ['Bronze', 'Silver', 'Gold', 'Champion', 'Legend'] as const;
/** the league rank of a ward's level (the leagues' levels: 1-4, 5-10, 11-16, 17-22, 23+) */
export const wardRank = (level: number) => (level <= 4 ? 0 : level <= 10 ? 1 : level <= 16 ? 2 : level <= 22 ? 3 : 4);

/** the purse of a ward's win */
export const wardPurse = (level: number) => Math.round(victoryGold(level) * WARD_PURSE_SHARE);

/** a ward's or an opponent's armour from its look, and its weapon */
function equipmentOf(ward: Ward): EquipmentLoadout {
  const loadout: EquipmentLoadout = { weapon: `${ward.family}${ward.tier}` };
  for (const slot of EQUIP_SLOTS) if (ward.look[slot] > 0) loadout[slot] = ward.look[slot];
  return loadout;
}

/** the combat setup of a ward in its gear */
export function wardFighter(ward: Ward): FighterSetup {
  const equipment = equipmentOf(ward);
  const maxHealth = deriveStats(resolveAttributes(ward.attributes), equipment).maxHealth;
  return { ...wardSetup(ward, maxHealth), equipment };
}

export interface WardOpponent {
  readonly ward: Ward;
  readonly profile: AiProfile;
}

/** the league fighter a ward meets: a fighter of its level, grown from the seed */
export function wardOpponent(seed: number, ward: Ward): WardOpponent {
  const foe = generateRecruit(seed ^ 0x2545f491, seed % 3 === 0 ? 'tavern' : 'market', ward.level + 1).ward;
  return { ward: { ...foe, wounds: [], fatigue: 0 }, profile: seed % 2 ? 'aggressor' : 'defender' };
}

/** the bout as it starts: the ward on the left */
export function startWardBout(seed: number, ward: Ward, opponent: WardOpponent): CombatState {
  return createCombat(seed, wardFighter(ward), { ...wardFighter(opponent.ward), statusResistances: {} });
}

/** has the ward had enough: under its yield line, or told to yield */
export function wardYields(state: CombatState, ward: Ward, order: WardOrder): boolean {
  if (order === 'yield') return true;
  const f = state.fighters.player;
  return f.health > 0 && f.health / f.stats.maxHealth < yieldsBelow(ward);
}

/** the default order of an auto bout: the ward's own style */
export const naturalOrder = (ward: Ward): Exclude<WardOrder, 'yield'> =>
  ward.attributes.might + ward.attributes.agility >= ward.attributes.guard + ward.attributes.vitality ? 'press' : 'hold';

export interface WardBout {
  readonly ward: string;
  readonly name: string;
  readonly opponent: string;
  readonly won: boolean;
  readonly yielded: boolean;
  /** the ward's health left over its maximum, 0-1 */
  readonly healthShare: number;
  readonly purse: number;
}

/** an automatic bout to the end: AI against AI, the ward yields when its order or its nerve says so */
export function autoWardBout(seed: number, ward: Ward, order: Exclude<WardOrder, 'yield'> = naturalOrder(ward)): WardBout {
  const opponent = wardOpponent(seed, ward);
  let state = startWardBout(seed, ward, opponent);
  const ai = { player: seed ^ 0x9e3779b9, enemy: seed ^ 0x85ebca6b };
  let yielded = false;
  for (let turn = 0; turn < MAX_TURNS && state.winner === null; turn++) {
    if (state.active === 'player' && wardYields(state, ward, order)) {
      yielded = true;
      break;
    }
    const side = state.active;
    const decision = chooseAction(state, side === 'player' ? ORDER_PROFILE[order] : opponent.profile, ai[side]);
    ai[side] = decision.rngState;
    state = performAction(state, decision.action).state;
  }
  return boutResult(ward, opponent, state, yielded);
}

/** the result of a ward's bout, auto or watched */
export function boutResult(ward: Ward, opponent: WardOpponent, state: CombatState, yielded: boolean): WardBout {
  const f = state.fighters.player;
  const won = !yielded && state.winner === 'player';
  return {
    ward: ward.id, name: ward.name, opponent: opponent.ward.name, won, yielded,
    healthShare: Math.max(0, f.health / f.stats.maxHealth), purse: won ? wardPurse(ward.level) : 0,
  };
}

export interface WardOutcome extends WardBout {
  readonly wound?: Ward['wounds'][number]['kind'];
  readonly died?: boolean;
  /** the school's new entry in the Book of Duels */
  readonly entry?: string;
}

/**
 * What a bout leaves: morale, fatigue, perhaps a wound (none on a yield), perhaps death in Ironman; the purse goes to
 * the week's winnings; a first win at the ward's rank is signed for the school.
 */
export function settleWardBout(character: SavedCharacter, bout: WardBout, roll01: number): { character: SavedCharacter; outcome: WardOutcome } {
  const ludus = ludusOf(character);
  const wards = wardsOf(character);
  const ward = wards.find((w) => w.id === bout.ward);
  if (!ludus || !ward) return { character, outcome: bout };
  const after = bout.yielded ? { ...afterWardBout(ward, false, 1, 1), morale: Math.max(0, ward.morale - 5) } : afterWardBout(ward, bout.won, bout.healthShare, roll01);
  const wound = after.wounds.length > ward.wounds.length ? after.wounds.at(-1)!.kind : undefined;
  const fell = !bout.won && !bout.yielded && bout.healthShare <= 0;
  const death = DEATH_CHANCE * (1 - roomValue(ludus, 'chapel') / 100);
  const died = ludus.ironman === true && fell && (1 - roll01) < death;
  const day = storyOf(character).day;
  const rank = wardRank(ward.level);
  const school = character.duelBook?.school ?? [];
  const signs = bout.won && !school.some((s) => s.ward === ward.id && s.rank === rank);
  const entry = signs ? `${ward.name} wins in ${WARD_RANKS[rank]}` : undefined;
  return {
    character: {
      ...character,
      wards: died ? wards.filter((w) => w.id !== ward.id) : wards.map((w) => (w.id === ward.id ? after : w)),
      ludus: { ...ludus, weekWinnings: (ludus.weekWinnings ?? 0) + bout.purse },
      ...(signs && { duelBook: { challenges: character.duelBook?.challenges ?? [], school: [...school, { ward: ward.id, name: ward.name, rank, day }] } }),
    },
    outcome: { ...bout, ...(wound && { wound }), ...(died && { died }), ...(entry && { entry }) },
  };
}

/** can the ward fight today: rested enough and no heavy wound */
export const readyToFight = (ward: Ward) => ward.fatigue < FIGHT_FATIGUE && !ward.wounds.some((w) => w.kind === 'heavy');

export interface SchoolDay {
  readonly day: number;
  readonly bouts: readonly WardOutcome[];
  /** names of the wards who walked out on Ledger Day */
  readonly left: readonly string[];
  readonly ledger?: LedgerReport;
}

/**
 * Every school day from the last one settled to today: the rested wards fight, the others rest; on Ledger Day the
 * week runs and the books are settled. Returns the save after them and the days, for the evening report.
 */
export function settleSchool(character: SavedCharacter, seed: number): { character: SavedCharacter; days: SchoolDay[] } {
  const start = ludusOf(character);
  if (!start) return { character, days: [] };
  const today = storyOf(character).day;
  let c: SavedCharacter = { ...character, ludus: start, wards: wardsOf(character) };
  let last = start.lastDay ?? today;
  const days: SchoolDay[] = [];
  let rng = (seed ^ Math.imul(last + 1, 0x9e3779b1)) >>> 0 || 1;
  const roll = () => {
    const next = nextRandom(rng);
    rng = next.state;
    return next.value;
  };
  while (last < today) {
    const day = last + 1;
    c = { ...c, story: { ...storyOf(c), day } };
    const bouts: WardOutcome[] = [];
    // wards out on a mission (#305) neither fight nor rest at home until the day they are back
    const away = new Set((c.missions ?? []).filter((m) => m.returns > day).flatMap((m) => m.wards));
    for (const ward of c.wards ?? []) {
      if (away.has(ward.id)) continue;
      if (!readyToFight(ward)) {
        c = { ...c, wards: c.wards!.map((w) => (w.id === ward.id ? { ...w, fatigue: Math.max(0, w.fatigue - REST_PER_DAY) } : w)) };
        continue;
      }
      const bout = autoWardBout(Math.floor(roll() * 0xffffffff), ward);
      const settled = settleWardBout(c, bout, roll());
      c = settled.character;
      bouts.push(settled.outcome);
    }
    let left: string[] = [];
    let ledger: LedgerReport | undefined;
    const ludus = c.ludus!;
    if (ludus.nextLedger <= day) {
      const weekly = (c.wards ?? []).map((w) => wardWeek(w, ludus));
      left = leaving(weekly).map((w) => w.name);
      const staying = weekly.filter((w) => !left.includes(w.name));
      const week = ledgerDay(ludus, c.gold, {
        fame: storyOf(c).reputation.fame, wards: boardUnits(staying),
        wardWinnings: ludus.weekWinnings ?? 0, otherIncome: showmenGold(staying),
      });
      ledger = week.report;
      c = { ...c, gold: week.gold, wards: staying, ludus: { ...week.state, ...keepOptions(ludus), weekWinnings: 0 } };
    }
    c = { ...c, ludus: { ...c.ludus!, lastDay: day } };
    days.push({ day, bouts, left, ...(ledger && { ledger }) });
    last = day;
  }
  if (start.lastDay === undefined) c = { ...c, ludus: { ...c.ludus!, lastDay: today } };
  return { character: { ...c, story: storyOf(character) }, days };
}

const keepOptions = (ludus: LudusState) => (ludus.ironman ? { ironman: true } : {});

/** Ironman or the safe ludus, for this game */
export function setIronman(character: SavedCharacter, on: boolean): SavedCharacter {
  const ludus = ludusOf(character);
  if (!ludus) return character;
  const rest: LudusState = { ...ludus };
  delete (rest as { ironman?: boolean }).ironman;
  return { ...character, ludus: on ? { ...rest, ironman: true } : rest };
}

/** a short evening report of school days: "Stub beat Crixus · Bale yielded · +46 gold this week" */
export function schoolReport(days: readonly SchoolDay[]): string | undefined {
  const bouts = days.flatMap((d) => d.bouts);
  const left = days.flatMap((d) => d.left);
  const ledgers = days.flatMap((d) => (d.ledger ? [d.ledger] : []));
  if (!bouts.length && !left.length && !ledgers.length) return undefined;
  const parts = bouts.map((b) => (b.died ? `${b.name} fell for good` : b.won ? `${b.name} beat ${b.opponent}`
    : b.yielded ? `${b.name} yielded` : `${b.name} lost${b.wound ? ` (${b.wound} wound)` : ''}`));
  for (const name of left) parts.push(`${name} walked out`);
  for (const l of ledgers) parts.push(`Ledger Day ${l.net >= 0 ? '+' : ''}${l.net} gold${l.instalmentPaid ? '' : ', instalment missed'}`);
  return parts.join(' · ');
}
