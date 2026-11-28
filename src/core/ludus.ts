/**
 * Magpie's ludus (#300, docs/SCENARIUSZ.md 5.3): the school the hero becomes a partner in after the Silver league.
 * Seven rooms, each at level 1-3, Mother Vesk's debt, and Ledger Day every seven days of the story calendar (#291):
 * income (the show arena, the wards' winnings, tuition, sponsors) minus costs (board for the wards, wages and repairs by
 * the rooms' levels, the instalment of the debt). The hero's gold pays what the week does not.
 *
 * An instalment that cannot be paid is not taken: it goes back on the debt with a penalty, and Mother Vesk remembers.
 * The second missed instalment in a row costs a room: her men carry off the best of it (its level drops by one).
 *
 * Pure functions on `LudusState`; the wards (#301) and the screen come later and give `LedgerContext` its numbers.
 * Balance (docs/BALANS.md): mid-game the ludus should bring ~30-40% of the hero's income, never more than the fights.
 */
import type { SavedCharacter } from './save';
import { storyOf } from './story';

export const LUDUS_ROOMS = ['barracks', 'training', 'infirmary', 'kitchen', 'maptable', 'showArena', 'chapel'] as const;
export type LudusRoom = (typeof LUDUS_ROOMS)[number];

export const MAX_ROOM_LEVEL = 3;
/** days between two Ledger Days */
export const LEDGER_DAYS = 7;
/** the champion whose fall opens the ludus (act 1, after Silver) */
export const LUDUS_OPENS_AFTER = 'silver-champion';

/** what Magpie owes Mother Vesk when the hero becomes his partner */
export const STARTING_DEBT = 800;
/** paid on every Ledger Day while there is debt */
export const INSTALMENT = 40;
/** a missed instalment goes back on the debt with this share on top */
export const MISSED_PENALTY = 0.25;
/** missed instalments in a row after which Mother Vesk takes a room's level */
export const SEIZE_AFTER = 2;

export interface RoomRule {
  readonly name: string;
  readonly purpose: string;
  /** gold to raise the room to level 2 and to level 3 */
  readonly upgrade: readonly [number, number];
  /** the room's number at levels 1, 2 and 3 (what it means: `purpose`) */
  readonly value: readonly [number, number, number];
}

export const ROOM_RULES: Readonly<Record<LudusRoom, RoomRule>> = {
  barracks: { name: 'Barracks', purpose: 'wards the school can house', upgrade: [250, 600], value: [2, 4, 6] },
  training: { name: 'Training Yard', purpose: 'experience each ward gains a week', upgrade: [200, 500], value: [10, 20, 35] },
  infirmary: { name: 'Infirmary', purpose: 'wounds mended a week', upgrade: [200, 500], value: [1, 2, 3] },
  kitchen: { name: 'Kitchen', purpose: 'morale the wards gain a week', upgrade: [150, 400], value: [0, 5, 10] },
  maptable: { name: 'Map Table', purpose: 'missions out at once', upgrade: [200, 500], value: [1, 2, 3] },
  showArena: { name: 'Show Arena', purpose: 'gold a week, plus one per point of Fame', upgrade: [300, 700], value: [15, 35, 60] },
  chapel: { name: 'Chapel', purpose: 'percent less chance a ward dies', upgrade: [150, 400], value: [0, 25, 50] },
};

/** board for each ward a week */
export const BOARD_PER_WARD = 6;
/** wages and repairs a week for each level of every room */
export const UPKEEP_PER_LEVEL = 3;

export interface LudusState {
  readonly rooms: Readonly<Record<LudusRoom, number>>;
  readonly debt: number;
  /** instalments missed in a row */
  readonly missed: number;
  /** the story day of the next Ledger Day */
  readonly nextLedger: number;
  /** the last school day whose ward bouts are settled (#303) */
  readonly lastDay?: number;
  /** the wards' purses since the last Ledger Day, paid on it (#303) */
  readonly weekWinnings?: number;
  /** Ironman (#303): a ward beaten to the sand may die; without it the ludus is safe */
  readonly ironman?: boolean;
}

/** what the rest of the game tells a Ledger Day about the week (the wards are #301) */
export interface LedgerContext {
  /** the Fame reputation (-100..100) */
  readonly fame: number;
  readonly wards: number;
  /** gold the wards won in the week */
  readonly wardWinnings?: number;
  /** tuition and sponsors in the week */
  readonly otherIncome?: number;
}

export interface LedgerReport {
  readonly day: number;
  readonly income: { readonly show: number; readonly wards: number; readonly other: number };
  readonly costs: { readonly board: number; readonly upkeep: number; readonly instalment: number };
  /** income minus costs: what the hero's gold gains or pays */
  readonly net: number;
  readonly instalmentPaid: boolean;
  /** the room whose level Mother Vesk took */
  readonly seized?: LudusRoom;
}

export function newLudus(day: number): LudusState {
  const rooms = Object.fromEntries(LUDUS_ROOMS.map((r) => [r, 1])) as Record<LudusRoom, number>;
  return { rooms, debt: STARTING_DEBT, missed: 0, nextLedger: day + LEDGER_DAYS };
}

/** has the hero become Magpie's partner yet? */
export const ludusOpen = (character: Pick<SavedCharacter, 'leagueWins'>) => character.leagueWins?.includes(LUDUS_OPENS_AFTER) === true;

/** the ludus of a save: kept, or a new one from the day it opens; undefined before the Silver champion falls */
export function ludusOf(character: SavedCharacter): LudusState | undefined {
  if (character.ludus) return character.ludus;
  return ludusOpen(character) ? newLudus(storyOf(character).day) : undefined;
}

/** the room's number at its level (`ROOM_RULES[room].value`) */
export const roomValue = (state: LudusState, room: LudusRoom) => ROOM_RULES[room].value[state.rooms[room] - 1];

/** gold to raise a room one level, or undefined at the top */
export function upgradeCost(state: LudusState, room: LudusRoom): number | undefined {
  const level = state.rooms[room];
  return level >= MAX_ROOM_LEVEL ? undefined : ROOM_RULES[room].upgrade[level - 1];
}

export type UpgradeResult =
  | { readonly ok: true; readonly character: SavedCharacter }
  | { readonly ok: false; readonly reason: 'closed' | 'max' | 'gold' };

/** raise a room one level, paid from the hero's gold */
export function upgradeRoom(character: SavedCharacter, room: LudusRoom): UpgradeResult {
  const state = ludusOf(character);
  if (!state) return { ok: false, reason: 'closed' };
  const cost = upgradeCost(state, room);
  if (cost === undefined) return { ok: false, reason: 'max' };
  if (character.gold < cost) return { ok: false, reason: 'gold' };
  return {
    ok: true,
    character: { ...character, gold: character.gold - cost, ludus: { ...state, rooms: { ...state.rooms, [room]: state.rooms[room] + 1 } } },
  };
}

/** the week's income from the show arena: the room's base and a gold per point of Fame */
export const showIncome = (state: LudusState, fame: number) => roomValue(state, 'showArena') + Math.max(0, Math.round(fame));

/** wages and repairs: every level of every room */
export const upkeep = (state: LudusState) => LUDUS_ROOMS.reduce((sum, r) => sum + state.rooms[r], 0) * UPKEEP_PER_LEVEL;

/**
 * One Ledger Day against the gold the hero has: the week's income and costs, then the instalment if the gold covers
 * it. Gold never goes below 0: costs the hero cannot pay are written off (the wards eat less), but a missed
 * instalment goes back on the debt with `MISSED_PENALTY`, and the `SEIZE_AFTER`-th in a row costs a room's level.
 */
export function ledgerDay(state: LudusState, gold: number, context: LedgerContext): { state: LudusState; gold: number; report: LedgerReport } {
  const income = { show: showIncome(state, context.fame), wards: Math.max(0, context.wardWinnings ?? 0), other: Math.max(0, context.otherIncome ?? 0) };
  const board = Math.max(0, context.wards) * BOARD_PER_WARD;
  const kept = upkeep(state);
  let purse = Math.max(0, gold + income.show + income.wards + income.other - board - kept);
  const due = Math.min(INSTALMENT, state.debt);
  let debt = state.debt;
  let missed = state.missed;
  let rooms = state.rooms;
  let seized: LudusRoom | undefined;
  const paid = due === 0 || purse >= due;
  if (due > 0 && paid) {
    purse -= due;
    debt -= due;
    missed = 0;
  } else if (due > 0) {
    debt += Math.ceil(due * MISSED_PENALTY);
    missed += 1;
    if (missed >= SEIZE_AFTER) {
      seized = roomToSeize(rooms);
      if (seized) rooms = { ...rooms, [seized]: rooms[seized] - 1 };
      missed = 0;
    }
  }
  const report: LedgerReport = {
    day: state.nextLedger,
    income,
    costs: { board, upkeep: kept, instalment: paid ? due : 0 },
    net: purse - gold,
    instalmentPaid: paid,
    ...(seized && { seized }),
  };
  return { state: { rooms, debt, missed, nextLedger: state.nextLedger + LEDGER_DAYS }, gold: purse, report };
}

/** the room Mother Vesk's men carry off: the highest level above 1, the show arena first (it is what sells) */
function roomToSeize(rooms: Readonly<Record<LudusRoom, number>>): LudusRoom | undefined {
  const order: readonly LudusRoom[] = ['showArena', 'chapel', 'kitchen', 'maptable', 'training', 'infirmary', 'barracks'];
  const top = Math.max(...order.map((r) => rooms[r]));
  return top > 1 ? order.find((r) => rooms[r] === top) : undefined;
}

/**
 * Every Ledger Day that has come by the save's story day, in order (a long journey may pass several). Returns the save
 * with the ludus and the gold after them, and a report for each, for the evening notice.
 */
export function settleLudus(character: SavedCharacter, context: LedgerContext): { character: SavedCharacter; reports: LedgerReport[] } {
  let state = ludusOf(character);
  if (!state) return { character, reports: [] };
  const today = storyOf(character).day;
  let gold = character.gold;
  const reports: LedgerReport[] = [];
  while (state.nextLedger <= today) {
    const week = ledgerDay(state, gold, context);
    state = week.state;
    gold = week.gold;
    reports.push(week.report);
  }
  return { character: { ...character, gold, ludus: state }, reports };
}

export function isLudusState(value: unknown): value is LudusState {
  if (typeof value !== 'object' || value === null) return false;
  const { rooms, debt, missed, nextLedger, lastDay, weekWinnings, ironman } = value as Record<string, unknown>;
  return typeof rooms === 'object' && rooms !== null
    && LUDUS_ROOMS.every((r) => {
      const level = (rooms as Record<string, unknown>)[r];
      return Number.isSafeInteger(level) && (level as number) >= 1 && (level as number) <= MAX_ROOM_LEVEL;
    })
    && Number.isSafeInteger(debt) && (debt as number) >= 0
    && Number.isSafeInteger(missed) && (missed as number) >= 0
    && Number.isSafeInteger(nextLedger)
    && (lastDay === undefined || Number.isSafeInteger(lastDay))
    && (weekWinnings === undefined || (Number.isSafeInteger(weekWinnings) && (weekWinnings as number) >= 0))
    && (ironman === undefined || typeof ironman === 'boolean');
}
