import { describe, expect, it } from 'vitest';
import { chooseAction } from './ai';
import { createCombat, getActionOptions, getCombatSlotOptions, performAction } from './combat';
import { newStory } from './story';
import { TECHNIQUES, learnedTechniques, techniqueFlag } from './techniques';
import {
  SANDSTORM_PENALTY, TRIAL_RULES, TRIAL_RULE_TEXT, afterTrialBout, isTrialRule, masterDeadFlag, startTrial, trialOpponentAttributes,
  trialStatus, winTrial,
} from './trials';
import type { CombatState, Fighter, FighterSetup, FighterSide } from './types';
import { MASTERS, findMaster } from '../data/masters';
import type { SavedCharacter } from './save';

const spread = (n: number) => Math.imul(n, 0x9e3779b1) >>> 0;
const at = (gap: number, player: FighterSetup = {}, enemy: FighterSetup = {}, seed = 1) =>
  createCombat(spread(seed), { position: 6, ...player }, { position: 6 + gap, ...enemy });
const patch = (state: CombatState, side: FighterSide, change: Partial<Fighter>): CombatState =>
  ({ ...state, fighters: { ...state.fighters, [side]: { ...state.fighters[side], ...change } } });
const actions = (state: CombatState) => getActionOptions(state).map((o) => o.action);
const chanceOf = (state: CombatState, action = 'normal') => getActionOptions(state).find((o) => o.action === action)!.hitChance!;

describe('the Masters’ trial rules (#296)', () => {
  it('no retreat: no step back and no Sand Veil for the one who takes the trial', () => {
    const free = patch(at(1, { techniques: TECHNIQUES }), 'player', { rhythm: 100 });
    expect(actions(free)).toContain('step_back');
    expect(actions(free)).toContain('sand_veil');
    const bound = patch(at(1, { techniques: TECHNIQUES, trialRules: ['no_retreat'] }), 'player', { rhythm: 100 });
    expect(actions(bound)).not.toContain('step_back');
    expect(actions(bound)).not.toContain('sand_veil');
    expect(actions(bound)).toContain('step_forward');
    expect(performAction(bound, 'step_back').ok).toBe(false);
  });

  it('sandstorm: every blow lands less often, both fighters’', () => {
    // the storm takes off what a taunt of the same size would
    const storm = at(1, { trialRules: ['sandstorm'] });
    const taunted = (side: FighterSide) => patch(at(1), side, { tauntPenalty: SANDSTORM_PENALTY });
    expect(chanceOf(storm)).toBeLessThan(chanceOf(at(1)));
    expect(chanceOf(storm)).toBe(chanceOf(taunted('player')));
    // the opponent's blows too: its turn
    const enemyTurn = (s: CombatState) => ({ ...s, active: 'enemy' as const });
    expect(chanceOf(enemyTurn(storm))).toBe(chanceOf(enemyTurn(taunted('enemy'))));
  });

  it('no healing: tonics, staples and tape cannot be used; spells on the opponent still can', () => {
    const slots = [{ id: 'glue-tonic', quantity: 2 }, { id: 'staples', quantity: 1 }, { id: 'repair-tape', quantity: 1 }, { id: 'ember' }] as FighterSetup['slots'];
    const setup = { slots, attributes: { arcana: 10 } };
    const free = getCombatSlotOptions(at(1, setup));
    expect(free.filter((o) => o.unavailable)).toEqual([]);
    const bound = getCombatSlotOptions(at(1, { ...setup, trialRules: ['no_healing'] }));
    expect(bound.filter((o) => o.unavailable === 'trial').map((o) => o.id).sort()).toEqual(['glue-tonic', 'repair-tape', 'staples']);
    expect(bound.find((o) => o.id === 'ember')!.unavailable).toBeUndefined();
    const tonic = bound.find((o) => o.id === 'glue-tonic')!;
    expect(performAction(at(1, { ...setup, trialRules: ['no_healing'] }), { slot: tonic.slot, target: tonic.target }).ok).toBe(false);
  });

  it('burning blade: a landed blow sets both fighters alight', () => {
    for (let seed = 1; seed < 60; seed++) {
      const state = at(1, { trialRules: ['own_fire'], attributes: { precision: 20 } }, {}, seed);
      const result = performAction(state, 'normal');
      const attack = result.events.find((e) => e.type === 'attack');
      if (attack?.type !== 'attack' || attack.damage === 0 || result.state.winner) continue;
      expect(result.state.fighters.enemy.statuses.some((s) => s.kind === 'burning')).toBe(true);
      expect(result.state.fighters.player.statuses.some((s) => s.kind === 'burning')).toBe(true);
      return;
    }
    throw new Error('no blow landed');
  });

  it('a bout with every rule still plays to the end under the AI', () => {
    let state = at(4, { trialRules: [...TRIAL_RULES], techniques: TECHNIQUES }, {}, 7);
    let ai = 7;
    for (let turn = 0; turn < 400 && state.winner === null; turn++) {
      const decision = chooseAction(state, state.active === 'player' ? 'aggressor' : 'defender', ai);
      ai = decision.rngState;
      const result = performAction(state, decision.action);
      expect(result.ok).toBe(true);
      expect(result.events.some((e) => e.type === 'move' && e.fighter === 'player' && e.kind === 'step_back')).toBe(false);
      state = result.state;
    }
    expect(state.winner).not.toBeNull();
  });
});

describe('the Masters’ trials (#296)', () => {
  it('every Master has a trial that teaches the Master’s technique behind a book threshold', () => {
    for (const m of MASTERS) {
      expect(m.rules.master).toBe(m.id);
      expect(m.rules.technique).toBe(m.technique);
      expect(m.rules.gate).toBe(`trial.${m.id}`);
      expect(m.rules.rules.every(isTrialRule)).toBe(true);
      // a trial of bouts has an opponent; Brann's is a dungeon
      expect(m.rules.bouts > 0 ? m.opponent !== undefined : m.rules.dungeon !== undefined).toBe(true);
    }
    const used = new Set(MASTERS.flatMap((m) => m.rules.rules));
    expect([...used].sort()).toEqual([...TRIAL_RULES].sort());
    for (const rule of TRIAL_RULES) expect(TRIAL_RULE_TEXT[rule].text.length).toBeGreaterThan(0);
    expect(findMaster('sefa')!.rules.bouts).toBe(3);
  });

  it('opens with the book, closes with the Master’s death, ends when won', () => {
    const hask = findMaster('old-hask')!.rules;
    const blank = { leagueWins: [], story: newStory() } as unknown as SavedCharacter;
    expect(trialStatus(blank, newStory(), hask)).toBe('closed');
    const champion = { ...blank, leagueWins: ['quay-rookie', 'bronze-champion', 'silver-bell', 'legend-champion'] } as unknown as SavedCharacter;
    expect(trialStatus(champion, newStory(), hask)).toBe('open');
    const won = winTrial(newStory(), hask);
    expect(trialStatus(champion, won, hask)).toBe('won');
    expect(learnedTechniques(won)).toEqual(['feint_step']);
    expect(won.flags[techniqueFlag('feint_step')]).toBe(true);
    const dead = { ...newStory(), flags: { [masterDeadFlag('old-hask')]: true } };
    expect(trialStatus(champion, dead, hask)).toBe('dead');
  });

  it('a run of bouts: health carries without healing, a loss starts over, the last win completes it', () => {
    const sefa = findMaster('sefa')!.rules;
    const run = startTrial(sefa);
    const first = afterTrialBout(sefa, run, true, 41);
    expect(first).toEqual({ outcome: 'next', run: { master: 'sefa', won: 1, health: 41 } });
    if (first.outcome !== 'next') throw new Error();
    const second = afterTrialBout(sefa, first.run, true, 0.2);
    expect(second.outcome === 'next' && second.run.health).toBe(1);
    if (second.outcome !== 'next') throw new Error();
    expect(afterTrialBout(sefa, second.run, true, 10)).toEqual({ outcome: 'won' });
    expect(afterTrialBout(sefa, second.run, false, 0)).toEqual({ outcome: 'lost' });
    // one bout, health not carried
    const kindler = findMaster('kindler')!.rules;
    expect(afterTrialBout(kindler, startTrial(kindler), true, 3)).toEqual({ outcome: 'won' });
    expect(() => startTrial(findMaster('brann')!.rules)).toThrow(RangeError);
  });
});

describe('a trial’s opponent (#296)', () => {
  it('grows to the hero’s level with the Master’s shape and edge', () => {
    const hask = findMaster('old-hask')!.opponent!;
    const total = (a: object) => (Object.values(a) as number[]).reduce((s, v) => s + v, 0);
    expect(total(trialOpponentAttributes(hask.attributes, 1))).toBe(40);
    expect(total(trialOpponentAttributes(hask.attributes, 11))).toBe(90);
    expect(total(trialOpponentAttributes(hask.attributes, 11, 1.08))).toBe(97);
    const grown = trialOpponentAttributes(hask.attributes, 20);
    expect(grown.precision).toBeGreaterThan(grown.arcana);
    expect(Object.values(grown).every((v) => Number.isSafeInteger(v) && v >= 0)).toBe(true);
  });
});
