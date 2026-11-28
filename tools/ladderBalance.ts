/**
 * Balance over the career (#360, docs/BALANS.md "Drabinka, bronie i atrybuty"):
 *  - the ladder: a hero of each bout's level against that bout's fighter, as the game builds it;
 *  - weapon families against each other with the same attributes and armour;
 *  - attributes: six points put into one attribute against the same six spread over the combat six;
 *  - the Masters' trials at several hero levels.
 * The hero is played by the thinking AI (aggressor), so a careful human should do at least as well.
 *
 *   npm test -- src/core/ladderBalance.test.ts --silent=false
 */
import { chooseAction } from '../src/core/ai';
import type { AiProfile } from '../src/core/ai';
import { createCombat, performAction } from '../src/core/combat';
import { afterTrialBout, startTrial } from '../src/core/trials';
import type { Attributes, FighterSetup } from '../src/core/types';
import { MASTERS, trialOpponent } from '../src/data/masters';
import { PULPPORT_LEAGUES } from '../src/data/leagues';
import { KRAGMOOR_LADDER } from '../src/data/regions';
import { weapon, WEAPON_FAMILIES } from '../src/data/weapons';
import type { WeaponFamily } from '../src/data/weapons';
import { compareContenders } from './balance';

const COMBAT = ['might', 'agility', 'guard', 'precision', 'vitality', 'stamina'] as const;
type CombatAttribute = (typeof COMBAT)[number];

/** 10 points at creation and 5 a level (`core/progression.ts`) over a base of 5, spread over the six combat ones */
export function heroAttributes(level: number): Pick<Attributes, CombatAttribute> {
  const points = 10 + 5 * (level - 1);
  return Object.fromEntries(COMBAT.map((k, i) => [k, 5 + Math.floor(points / 6) + (i < points % 6 ? 1 : 0)])) as Pick<Attributes, CombatAttribute>;
}

/** five armour pieces of a tier and a weapon of it; tier 0 = no armour and the tier-1 blade */
function kit(tier: number, family: WeaponFamily = 'sword') {
  const armour = tier ? { helmet: tier, armor: tier, shoulders: tier, greaves: tier, boots: tier } : {};
  return { ...armour, weapon: weapon(family, Math.max(1, tier))!.id };
}

const percent = (wins: number, fights: number) => Math.round((wins / fights) * 1000) / 10;

/** the hero always moves first, as in the game */
function heroWins(hero: FighterSetup, enemy: FighterSetup, profile: AiProfile, bouts: number): number {
  let wins = 0;
  for (let i = 0; i < bouts; i++) {
    if (bout((Math.imul(i + 1, 0x9e3779b1) + 360) >>> 0, hero, enemy, profile).winner === 'player') wins++;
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

export function simulateLadder(bouts = 400) {
  const rungs = [
    ...Object.entries(PULPPORT_LEAGUES).flatMap(([league, list]) => list.map((b) => ({ league, ...b }))),
    ...KRAGMOOR_LADDER.map((b) => ({ league: 'kragmoor', ...b })),
  ];
  return rungs.map(({ league, id, level, profile, setup }) => {
    const tier = weaponTier(setup);
    const full = { level, attributes: heroAttributes(level) };
    // the slow growth the league's own fighters have: how much of the margin is the hero's attribute points alone
    const slow = 5 + Math.floor((level - 1) / 4);
    const asRival = { level, attributes: Object.fromEntries(COMBAT.map((k) => [k, slow])) };
    return {
      league, id, level, tier,
      sameTier: heroWins({ ...full, equipment: kit(tier) }, setup, profile, bouts),
      tierBelow: heroWins({ ...full, equipment: kit(tier - 1) }, setup, profile, bouts),
      noArmour: heroWins({ ...full, equipment: { weapon: `sword${tier}` } }, setup, profile, bouts),
      rivalGrowth: heroWins({ ...asRival, equipment: kit(tier) }, setup, profile, bouts),
    };
  });
}

function weaponTier(setup: FighterSetup): number {
  return Number(/\d+$/.exec(String(setup.equipment?.weapon ?? '1'))?.[0] ?? 1);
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
    const of = (family: WeaponFamily) => ({ level, attributes: heroAttributes(level), equipment: kit(tier, family) });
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
