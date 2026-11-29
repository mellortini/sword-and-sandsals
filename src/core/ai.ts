import { blockChance, getActionOptions, getDistance, minMeleeEnergy, performAction, strikeOf } from './combat';
import { RHYTHM_MAX } from './rhythm';
import { nextRandom } from './rng';
import { attackDamage, attackHitChance, isAttack } from './stats';
import type { ActionOption, CombatAction, CombatState, Fighter, FighterSide } from './types';
import { weaponReach } from './weapons';

export type AiProfile = 'aggressor' | 'defender' | 'lion' | 'bear' | 'brute' | 'enraged';

export interface AiDecision {
  action: CombatAction;
  /** AI random state for the next call; kept apart from the combat's own rolls */
  rngState: number;
}

/** Per-profile multipliers on top of the situational score of every action. */
const PROFILE_WEIGHTS: Record<AiProfile, Record<CombatAction, number>> = {
  aggressor: {
    quick: 1, normal: 1.2, power: 1.6, charge: 2.2,
    step_forward: 1, jump: 1.4, step_back: 0.1, block: 0.3, rest: 0.6, taunt: 0.3, net: 1,
    feint_step: 1.3, stone_guard: 0.8, sand_veil: 0.6, burning_edge: 1.4,
  },
  // #282: a defender that still answers blow for blow; the old, more passive one lost ~60% to the aggressor
  defender: {
    quick: 1.4, normal: 1.3, power: 1.0, charge: 0.9,
    step_forward: 1, jump: 0.8, step_back: 0.3, block: 1.0, rest: 0.9, taunt: 0.1, net: 1.2,
    feint_step: 1, stone_guard: 1.3, sand_veil: 1.1, burning_edge: 1,
  },
  lion: {
    quick: 1.8, normal: 1, power: 0.7, charge: 3.4,
    step_forward: 0.55, jump: 3.2, step_back: 0.05, block: 0.1, rest: 0.85, taunt: 0, net: 0,
    feint_step: 0, stone_guard: 0, sand_veil: 0, burning_edge: 0,
  },
  bear: {
    quick: 0.45, normal: 1.1, power: 2.9, charge: 0.55,
    step_forward: 1.6, jump: 0.08, step_back: 0.15, block: 1.15, rest: 1.2, taunt: 0, net: 0,
    feint_step: 0, stone_guard: 0, sand_veil: 0, burning_edge: 0,
  },
  // a dungeon boss (#61), first phase: slow and heavy, it waits behind its guard and swings to crush
  brute: {
    quick: 0.2, normal: 1.1, power: 2.8, charge: 0.3,
    step_forward: 1.4, jump: 0.05, step_back: 0.1, block: 1.3, rest: 1.1, taunt: 0.2, net: 0,
    // only a boss who knows them (#316: Corvin) has techniques to choose: the patient ones first
    feint_step: 0.6, stone_guard: 1.2, sand_veil: 0.4, burning_edge: 0.6,
  },
  // second phase, below half its health: enraged, it charges and flails, and hardly guards any more
  enraged: {
    quick: 2.2, normal: 1.3, power: 0.9, charge: 2.8,
    step_forward: 1.3, jump: 0.9, step_back: 0.05, block: 0.15, rest: 0.35, taunt: 0.5, net: 0,
    // enraged, a boss who knows them burns and feints
    feint_step: 1.2, stone_guard: 0.2, sand_veil: 0.8, burning_edge: 1.6,
  },
};

export function isAiProfile(value: unknown): value is AiProfile {
  return typeof value === 'string' && Object.hasOwn(PROFILE_WEIGHTS, value);
}

/**
 * Picks an action for the side whose turn it is (`state.active`).
 * Only actions from `getActionOptions` are considered, so the choice is always legal.
 * The same state, profile and `rngState` always give the same decision.
 */
export function chooseAction(state: CombatState, profile: AiProfile, rngState: number, guardWeight = 0): AiDecision {
  const options = getActionOptions(state);
  if (options.length === 0) throw new Error('No action available: the fight is over.');
  // a boss (#61) fights by its phase: a brute first, enraged below half its health
  const boss = state.fighters[state.active].boss;
  if (boss) return chooseByInstinct(state, options, boss.phase === 2 ? 'enraged' : 'brute', rngState, guardWeight);
  // gladiators think ahead with the real engine (#360); the beasts keep their instincts
  if (profile === 'aggressor' || profile === 'defender') return chooseByLookahead(state, options, profile, rngState, guardWeight);
  return chooseByInstinct(state, options, profile, rngState, guardWeight);
}

/**
 * The first AI (#6): every action weighted by how good it looks right now times the profile's taste, then drawn.
 * The beasts still fight like this; the balance tools use it to measure the thinking gladiators against (#360).
 */
export function chooseByInstinct(
  state: CombatState, options: readonly ActionOption[], profile: AiProfile, rngState: number, guardWeight = 0,
): AiDecision {
  const scored = options.map((option) => ({
    action: option.action,
    weight: situationalScore(state, option) * PROFILE_WEIGHTS[profile][option.action] + (option.action === 'block' ? guardWeight : 0),
  }));
  const total = scored.reduce((sum, s) => sum + s.weight, 0);
  const next = nextRandom(rngState);
  if (total <= 0) return { action: options[0].action, rngState: next.state };

  let roll = next.value * total;
  for (const s of scored) {
    roll -= s.weight;
    if (roll < 0) return { action: s.action, rngState: next.state };
  }
  return { action: scored[scored.length - 1].action, rngState: next.state };
}

/** How good an action looks right now, before the profile's taste is applied. */
function situationalScore(state: CombatState, option: ActionOption): number {
  const me = state.fighters[state.active];
  const foe = state.fighters[state.active === 'player' ? 'enemy' : 'player'];
  const distance = getDistance(state);
  const inMelee = distance <= weaponReach(me.weapon);
  const health = me.health / me.stats.maxHealth;
  const energy = me.energy / me.stats.maxEnergy;
  const foeCanStrike = distance <= weaponReach(foe.weapon) && foe.energy >= minMeleeEnergy(foe);

  // a Master's technique (#295) spends Rhythm: close to the Seventh Step it is worth less, the step is worth more
  const rhythmCost = option.rhythmCost ? Math.max(0.3, 1 - (me.rhythm ?? 0) / RHYTHM_MAX * 0.7) : 1;

  const strike = strikeOf(option.action);
  if (option.hitChance !== undefined && strike) {
    const damage = attackDamage(strike, me.stats, foe.stats);
    // hit chance times damage, measured against the foe's remaining health; a likely kill is worth a lot more
    let value = (option.hitChance / 100) * (damage / Math.max(1, foe.health)) * 10 + (option.hitChance / 100) * 2;
    if (damage >= foe.health) value *= 3;
    // Feint Step: best against a raised guard; Burning Edge: the fire is worth a few more blows, not on one already burning
    if (option.action === 'feint_step') value *= foe.guarding ? 2 : 1.1;
    if (option.action === 'burning_edge' && !foe.statuses.some((s) => s.kind === 'burning')) value *= 1.5;
    return isAttack(option.action) ? value : value * rhythmCost;
  }

  switch (option.action) {
    case 'step_forward':
    case 'jump':
      // closing in matters only while out of reach
      return inMelee ? 0.05 : 2;
    case 'step_back':
      return health < 0.35 && foeCanStrike ? 1 : 0.2;
    case 'block': {
      // a guard is worth what it blocks (#274): the blade alone parries less often than a shield
      const worth = (option.blockChance ?? me.stats.blockChance) / Math.max(1, me.stats.blockChance);
      return (foeCanStrike ? (health < 0.5 ? 1.6 : 0.8) : 0.15) * worth;
    }
    case 'rest': {
      // out of breath: nothing else helps
      if (me.energy < minMeleeEnergy(me)) return 20;
      const tired = (1 - energy) ** 2 * 3;
      // resting at a distance is safe, resting in the foe's reach is a gamble
      return foeCanStrike ? tired * 0.5 : tired * 1.5;
    }
    case 'taunt':
      return getDistance(state) > 0 ? 0.25 : 0.1;
    // the techniques' stances (#295): worth it only when a blow is coming
    case 'stone_guard': {
      const worth = (option.blockChance ?? me.stats.blockChance) / Math.max(1, me.stats.blockChance);
      // a block in it always earns the counter: worth more than a plain guard
      return (foeCanStrike ? (health < 0.5 ? 2.4 : 1.4) : 0.1) * worth * rhythmCost;
    }
    case 'sand_veil':
      return (foeCanStrike ? (health < 0.5 ? 1.4 : 0.8) : 0.05) * rhythmCost;
    case 'net': {
      // #258: a caught foe loses a turn; worth most when it is about to strike, nothing on one already caught
      if (foe.statuses.some((s) => s.kind === 'netted' || s.kind === 'stunned')) return 0;
      return ((option.hitChance ?? 0) / 100) * (foeCanStrike ? 1.4 : 0.6);
    }
    default:
      return 0.1;
  }
}

// ------------------------------------------------------------------ thinking ahead (#360)

/** how a gladiator weighs its own blows against the ones it takes, and how often it strays from the best move */
const STYLE: Record<'aggressor' | 'defender', { attack: number; defence: number; temperature: number; taste: number }> = {
  aggressor: { attack: 1.15, defence: 1.0, temperature: 0.12, taste: 0.3 },
  defender: { attack: 0.9, defence: 1.2, temperature: 0.12, taste: 0.8 },
};
/** how many times a move with dice in it (a blow, a net) is tried, each with other dice */
const SAMPLES = 4;
const WIN = 1000;
const ENERGY_WEIGHT = 1;

/**
 * Tries every legal move with the real engine (`performAction` on a copy, a few dice each) and scores where it leads
 * (`evaluate`), then picks one with a softmax: nearly always one of the best, now and then a near one, so a fight
 * is not a script. The profile tips the scale towards dealing or avoiding damage.
 */
function chooseByLookahead(
  state: CombatState, options: readonly ActionOption[], profile: 'aggressor' | 'defender', rngState: number, guardWeight: number,
): AiDecision {
  const me = state.active;
  const style = STYLE[profile];
  const scored = options.map((option) => {
    const dice = strikeOf(option.action) || option.action === 'net' ? SAMPLES : 1;
    let total = 0, tried = 0;
    for (let k = 0; k < dice; k++) {
      const trial = { ...state, rngState: (Math.imul(state.rngState ^ (k * 0x9e3779b1), 0x85ebca6b) ^ k) >>> 0 };
      const result = performAction(trial, option.action);
      if (!result.ok) continue;
      total += evaluate(result.state, me, style);
      tried++;
    }
    // the nemesis guards harder against what it remembers (#209); every profile leans a little to its own taste
    const guard = option.action === 'block' || option.action === 'stone_guard';
    const lastGuard = state.fighters[me].lastAction === 'block' || state.fighters[me].lastAction === 'stone_guard';
    // a guard raised turn after turn wins nothing (and the crowd jeers it): the second in a row is worth less
    const bias = (guard ? guardWeight * 0.4 - (lastGuard ? 0.6 : 0) : 0)
      + style.taste * Math.log(Math.max(0.05, PROFILE_WEIGHTS[profile][option.action]));
    return { action: option.action, score: tried ? total / tried + bias : -Infinity };
  }).filter((s) => Number.isFinite(s.score));

  const next = nextRandom(rngState);
  if (!scored.length) return { action: options[0].action, rngState: next.state };
  const best = Math.max(...scored.map((s) => s.score));
  const weights = scored.map((s) => Math.exp((s.score - best) / style.temperature));
  let roll = next.value * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < scored.length; i++) {
    roll -= weights[i];
    if (roll < 0) return { action: scored[i].action, rngState: next.state };
  }
  return { action: scored[scored.length - 1].action, rngState: next.state };
}

/**
 * expected damage of one plain blow from `a` on `b` over the rest of the bout, crits counted. A taunt's penalty lasts
 * one blow, so it is left out here (the coming blow, `threat` in `evaluate`, has it).
 */
function expectedBlow(a: Readonly<Fighter>, b: Readonly<Fighter>): number {
  const hit = attackHitChance('normal', a.stats, b.stats, 0) / 100;
  return hit * attackDamage('normal', a.stats, b.stats) * (1 + a.stats.criticalChance / 100);
}

/** health the statuses will still take (or give back) over their remaining turns */
function statusHealth(f: Readonly<Fighter>): number {
  let left = 0;
  for (const s of f.statuses) {
    const turns = Math.min(4, Number.isFinite(s.turns) ? s.turns : 4);
    if (s.kind === 'torn') left -= 2 * s.stacks * turns;
    if (s.kind === 'burning') left -= 4 * s.stacks * turns;
    if (s.kind === 'bleeding') left -= Math.max(2, Math.round(f.stats.maxHealth * 0.03)) * 4;
    if (s.kind === 'taped') left += 3 * s.stacks * turns;
    if (s.kind === 'stunned' || s.kind === 'netted') left -= expectedBlow(f, f) * 0.5;
  }
  return left;
}

/**
 * How good `state` is for `me`, in "turns": how many blows the foe still needs to fell me minus how many I need to fell
 * it, with the foe's best blow of its coming turn already taken off my health (lower if I stand guarded), the statuses
 * that keep ticking, energy for my next blow, Rhythm and the crowd.
 */
function evaluate(state: CombatState, me: FighterSide, style: { attack: number; defence: number }): number {
  if (state.winner) return state.winner === me ? WIN : -WIN;
  const foeSide: FighterSide = me === 'player' ? 'enemy' : 'player';
  const mine = state.fighters[me];
  const foe = state.fighters[foeSide];
  const myBlow = Math.max(0.5, expectedBlow(mine, foe));
  const foeBlow = Math.max(0.5, expectedBlow(foe, mine));

  // the foe moves next: its most dangerous blow, against my guard if I raised one. Out of its reach the blow only
  // comes a turn later (it steps in, I have stepped away: both turns spent), so distance is worth little on its own.
  let threat = 0;
  let stoneCounter = 0;
  if (state.active === foeSide) {
    const guarded = mine.guarding ? 1 - blockChance(mine) / 100 : 1;
    let best = 0;
    for (const option of getActionOptions(state)) {
      const strike = strikeOf(option.action);
      if (!strike || option.hitChance === undefined) continue;
      best = Math.max(best, (option.hitChance / 100) * attackDamage(strike, foe.stats, mine.stats) * (1 + foe.stats.criticalChance / 100));
    }
    const inReach = best > 0;
    // a guard lasts until my next turn: it stops only a blow that can come now, not one a turn away
    threat = (inReach ? best * guarded : foeBlow * 0.9) * (foe.energy >= minMeleeEnergy(foe) ? 1 : 0.4);
    // Stone Guard (#295): a blow it stops earns a counter for sure
    if (mine.stoneGuard && inReach) stoneCounter = style.attack * 0.6 * (blockChance(mine) / 100);
  }
  const myHealth = Math.max(0, mine.health + statusHealth(mine) - threat);
  const foeHealth = Math.max(0, foe.health + statusHealth(foe));
  let score = style.defence * (myHealth / foeBlow) - style.attack * (foeHealth / myBlow);
  // out of breath means a lost turn to rest
  if (mine.energy < minMeleeEnergy(mine)) score -= 1;
  score += ENERGY_WEIGHT * (mine.energy / mine.stats.maxEnergy - foe.energy / foe.stats.maxEnergy);
  score += ((mine.rhythm ?? 0) / RHYTHM_MAX) * 0.6;
  // a blow loaded by the gear (#349, #356): Coiled Spring after a step back, the Studded Hide's poise after a dodge
  if (mine.coiled) score += style.attack * 0.2;
  // a counter earned by a block (Stone Guard always earns it, #295): a free blow
  if (mine.counterReady) score += style.attack * 0.6;
  score += stoneCounter;
  if (mine.poised) score += style.attack * ((mine.setRules?.dodgeStrike ?? 0) / 100);
  score += (mine.crowd.favour - foe.crowd.favour) / 200;
  // the arena wants a fight: standing off out of reach is worth a little less every pace, so two careful gladiators
  // still close in instead of guarding and resting at a distance for ever
  score -= style.attack * 0.04 * Math.max(0, getDistance(state) - weaponReach(mine.weapon));
  return score;
}

