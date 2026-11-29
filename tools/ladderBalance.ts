/**
 * Balance over the career (#360, docs/BALANS.md "Drabinka, bronie i atrybuty"):
 *  - the ladder: a hero of each bout's level against that bout's fighter, as the game builds it;
 *  - weapon families against each other with the same attributes and armour;
 *  - attributes: six points put into one attribute against the same six spread over the combat six;
 *  - the Masters' trials at several hero levels.
 * `calibrateLadder` retunes every bout's edge (`data/ladderEdges.ts`) after a change to the combat or the weapons.
 * The hero is played by the thinking AI (aggressor), so a careful human should do at least as well.
 *
 *   npm test -- src/core/ladderBalance.test.ts --silent=false
 */
import { chooseAction } from '../src/core/ai';
import type { AiProfile } from '../src/core/ai';
import { createCombat, performAction } from '../src/core/combat';
import { rivalAttributes } from '../src/core/rivals';
import { afterTrialBout, startTrial } from '../src/core/trials';
import type { Attributes, FighterSetup } from '../src/core/types';
import { MASTERS, trialOpponent } from '../src/data/masters';
import { LADDER_VITALITY } from '../src/data/ladderEdges';
import { LADDER_SHAPES, PULPPORT_LEAGUES } from '../src/data/leagues';
import { KRAGMOOR_LADDER, RED_SANDS_LADDER } from '../src/data/regions';
import { AURELON_TOURNAMENT } from '../src/data/tournament';
import { weapon, WEAPON_FAMILIES, WEAPONS } from '../src/data/weapons';
import type { WeaponFamily } from '../src/data/weapons';
import { compareContenders } from './balance';

const COMBAT = ['might', 'agility', 'guard', 'precision', 'vitality', 'stamina'] as const;
type CombatAttribute = (typeof COMBAT)[number];

/** 10 points at creation and 5 a level (`core/progression.ts`) over a base of 5, spread over the six combat ones */
export function heroAttributes(level: number): Pick<Attributes, CombatAttribute> {
  const points = 10 + 5 * (level - 1);
  return Object.fromEntries(COMBAT.map((k, i) => [k, 5 + Math.floor(points / 6) + (i < points % 6 ? 1 : 0)])) as Pick<Attributes, CombatAttribute>;
}

/** the even build with enough Might for the weapon (#406), the missing points taken from the other five in turn */
export function wielderAttributes(level: number, family: WeaponFamily, tier: number): Pick<Attributes, CombatAttribute> {
  const out = heroAttributes(level);
  const need = weapon(family, Math.max(1, tier))!.minMight;
  const others = COMBAT.filter((k) => k !== 'might');
  for (let i = 0; out.might < need; i++) {
    out[others[i % others.length]]--;
    out.might++;
  }
  return out;
}

/** five armour pieces of a tier and a weapon of it; tier 0 = no armour and the tier-1 blade */
function kit(tier: number, family: WeaponFamily = 'sword') {
  const armour = tier ? { helmet: tier, armor: tier, shoulders: tier, greaves: tier, boots: tier } : {};
  return { ...armour, weapon: weapon(family, Math.max(1, tier))!.id };
}

const percent = (wins: number, fights: number) => Math.round((wins / fights) * 1000) / 10;

/** the hero always moves first, as in the game */
function heroWins(hero: FighterSetup, enemy: FighterSetup, profile: AiProfile, bouts: number, salt = 360): number {
  let wins = 0;
  for (let i = 0; i < bouts; i++) {
    if (bout((Math.imul(i + 1, 0x9e3779b1) + salt) >>> 0, hero, enemy, profile).winner === 'player') wins++;
  }
  return percent(wins, bouts);
}

function bout(seed: number, hero: FighterSetup, enemy: FighterSetup, profile: AiProfile) {
  let state = createCombat(seed, hero, enemy);
  let rng = seed ^ 0x5bd1e995;
  for (let n = 0; n < 300 && state.winner === null; n++) {
    const choice = chooseAction(state, state.active === 'player' ? 'aggressor' : profile, rng);
    rng = choice.rngState;
    state = performAction(state, choice.action).state;
  }
  return state;
}

const rungs = () => [
  ...Object.entries(PULPPORT_LEAGUES).flatMap(([league, list]) => list.map((b, i) => ({ league, step: i, ...b, isChampion: i === list.length - 1 }))),
  ...KRAGMOOR_LADDER.map((b, i) => ({ league: 'kragmoor', step: i, ...b, isChampion: i === KRAGMOOR_LADDER.length - 1 })),
  ...RED_SANDS_LADDER.map((b, i) => ({ league: 'redsands', step: i, ...b, isChampion: i === RED_SANDS_LADDER.length - 1 })),
  ...AURELON_TOURNAMENT.map((b, i) => ({ league: 'aurelon', step: i, ...b, isChampion: i === AURELON_TOURNAMENT.length - 1 })),
];

/**
 * The win rate each bout is tuned to (#379), the hero's gear and edge aside: Bronze is met a tier below the fighter's
 * weapon (its key gear is paid for only near its end), the later leagues in gear of that tier.
 */
export function ladderTarget(league: string, step: number, champion: boolean): { win: number; below: boolean } {
  if (league === 'bronze') return { win: champion ? 60 : [90, 85, 82, 78, 75][step], below: true };
  return { win: champion ? 57 : [80, 78, 75, 72, 70][step], below: false };
}

/** bisects every bout's edge until the hero wins its target share; the result goes into `data/ladderEdges.ts` */
export function calibrateLadder(bouts = 1000, league?: string, only?: string) {
  return rungs().filter((r) => (!league || r.league === league) && (!only || r.id === only)).map(({ league, step, isChampion, id, level, profile, setup }) => {
    const target = ladderTarget(league, step, isChampion);
    const tier = weaponTier(setup) - (target.below ? 1 : 0);
    const hero = { level, attributes: heroAttributes(level), equipment: kit(tier) };
    const minMight = WEAPONS.find((w) => w.id === setup.equipment?.weapon)?.minMight;
    let low = 0.5, high = 1.6, best = { edge: 1, win: -100 };
    for (let k = 0; k < 9; k++) {
      const edge = Math.round(((low + high) / 2) * 1000) / 1000;
      const attributes = rivalAttributes(LADDER_SHAPES.get(id)!, level, edge, minMight);
      attributes.vitality += LADDER_VITALITY[id] ?? 0;
      const win = heroWins(hero, { ...setup, attributes }, profile, bouts, 379);
      if (Math.abs(win - target.win) < Math.abs(best.win - target.win)) best = { edge, win };
      if (win > target.win) low = edge; else high = edge;
    }
    return { league, id, level, target: target.win, ...best };
  });
}

export function simulateLadder(bouts = 400) {
  return rungs().map(({ league, id, level, profile, setup }) => {
    const tier = weaponTier(setup);
    const full = { level, attributes: heroAttributes(level) };
    return {
      league, id, level, tier,
      sameTier: heroWins({ ...full, equipment: kit(tier) }, setup, profile, bouts),
      tierBelow: heroWins({ ...full, equipment: kit(tier - 1) }, setup, profile, bouts),
      noArmour: heroWins({ ...full, equipment: { weapon: `sword${tier}` } }, setup, profile, bouts),
    };
  });
}

function weaponTier(setup: FighterSetup): number {
  // the daggers have no tiers (#69): the Red Sands acrobats wear light gear two tiers below their league's
  const tier = /\d+$/.exec(String(setup.equipment?.weapon ?? '1'))?.[0];
  return tier ? Number(tier) : (setup.equipment?.helmet ?? -1) + 2;
}

const LEVELS = [{ level: 5, tier: 3 }, { level: 12, tier: 6 }, { level: 25, tier: 9 }];

function mirrored(a: FighterSetup, b: FighterSetup, pairs: number): number {
  let wins = 0, fights = 0;
  for (const profile of ['aggressor', 'defender'] as const) {
    const r = compareContenders({ setup: a, profile }, { setup: b, profile }, Math.ceil(pairs / 2));
    wins += r.wins;
    fights += r.fights;
  }
  return percent(wins, fights);
}

export function simulateWeapons(pairs = 250) {
  return LEVELS.map(({ level, tier }) => {
    const of = (family: WeaponFamily) => ({ level, attributes: wielderAttributes(level, family, tier), equipment: kit(tier, family) });
    const table = WEAPON_FAMILIES.map((a) => {
      const against = Object.fromEntries(WEAPON_FAMILIES.filter((b) => b !== a).map((b) => [b, mirrored(of(a), of(b), pairs)]));
      const values = Object.values(against);
      return { family: a, average: Math.round((values.reduce((s, v) => s + v, 0) / values.length) * 10) / 10, against };
    });
    return { level, tier, table };
  });
}

/** +6 in one attribute against +1 in each of the six, on the same even hero */
export function simulateAttributes(pairs = 500) {
  return LEVELS.map(({ level, tier }) => {
    const base = heroAttributes(level);
    const spread = Object.fromEntries(COMBAT.map((k) => [k, base[k] + 1])) as typeof base;
    const rows = Object.fromEntries(COMBAT.map((k) => [k, mirrored(
      { level, attributes: { ...base, [k]: base[k] + 6 }, equipment: kit(tier) },
      { level, attributes: spread, equipment: kit(tier) }, pairs,
    )]));
    return { level, tier, ...rows };
  });
}

/** whole trials (a run of bouts) with the hero's best gear of the level's tier */
export function simulateTrials(runs = 400) {
  const heroes = [{ level: 5, tier: 3 }, { level: 12, tier: 6 }, { level: 20, tier: 8 }];
  return MASTERS.flatMap((master) => {
    const { id, rules: trial, opponent } = master;
    if (!opponent || trial.bouts < 1) return [];
    return [{ master: id, results: heroes.map(({ level, tier }) => {
      const hero: FighterSetup = { level, attributes: heroAttributes(level), equipment: kit(tier), trialRules: [...trial.rules] };
      const enemy: FighterSetup = {
        level, equipment: kit(tier, opponent.family),
        attributes: trialOpponent(master, level)!.attributes,
      };
      let won = 0;
      for (let i = 0; i < runs; i++) {
        let run = startTrial(trial);
        for (let k = 0; ; k++) {
          const state = bout((Math.imul(i + 1, 0x9e3779b1) + k * 7919 + level) >>> 0,
            { ...hero, ...(run.health !== undefined && { health: run.health }) }, enemy, opponent.profile);
          const step = afterTrialBout(trial, run, state.winner === 'player', state.fighters.player.health);
          if (step.outcome === 'next') { run = step.run; continue; }
          if (step.outcome === 'won') won++;
          break;
        }
      }
      return { level, win: percent(won, runs) };
    }) }];
  });
}

/** the ladder again with the hero holding another weapon family, in the gear each target is set for */
export function simulateHeroWeapon(family: WeaponFamily, bouts = 400) {
  return rungs().map(({ league, step, isChampion, id, level, profile, setup }) => {
    const target = ladderTarget(league, step, isChampion);
    const tier = weaponTier(setup) - (target.below ? 1 : 0);
    const hero = { level, attributes: wielderAttributes(level, family, tier), equipment: kit(tier, family) };
    return { league, id, isChampion, target: target.win, win: heroWins(hero, setup, profile, bouts) };
  });
}
