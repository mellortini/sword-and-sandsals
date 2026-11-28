import { describe, expect, it } from 'vitest';
import { createCombat, getActionOptions, getAttackZoneOptions } from './combat';
import { tallyDuel } from './duelBook';
import { INTEL_FLAG, SCOUT_BONUS, hasIntel, intentText, rivalIntent, scoutReport, spendIntel } from './intel';
import { chooseAction } from './ai';
import { newStory, setFlag } from './story';
import { DUEL_CHALLENGES } from '../data/duelChallenges';

const at = (intel: boolean) => createCombat(3, { position: 6, ...(intel && { intel: true }) }, { position: 7, equipment: { helmet: 3, armor: 3 } });
const chance = (s: ReturnType<typeof at>, action = 'normal') => getActionOptions(s).find((o) => o.action === action)!.hitChance!;

describe('intelligence on a rival (#306)', () => {
  it('comes from the scout’s flag and is spent on the bout', () => {
    const story = setFlag(newStory(), INTEL_FLAG);
    expect(hasIntel({ story })).toBe(true);
    expect(hasIntel({ story: spendIntel(story) })).toBe(false);
    expect(spendIntel(newStory())).toEqual(newStory());
  });

  it('adds five points to every blow, shown on the buttons and the aimed blows', () => {
    // exactly what five points less penalty give (the shown chance then goes through the miss protection)
    const plain = at(false);
    const sharper = { ...plain, fighters: { ...plain.fighters, player: { ...plain.fighters.player, tauntPenalty: -SCOUT_BONUS } } };
    expect(chance(at(true))).toBe(chance(sharper));
    expect(chance(at(true))).toBeGreaterThan(chance(plain));
    expect(chance(at(true), 'power')).toBe(chance(sharper, 'power'));
    const zone = (s: ReturnType<typeof at>) => getAttackZoneOptions(s, 'normal').find((z) => z.zone === 'head')!.hitChance;
    expect(zone(at(true))).toBe(zone(sharper));
    // only the hero's: the rival's blows are as before
    const enemyTurn = (s: ReturnType<typeof at>) => ({ ...s, active: 'enemy' as const });
    expect(chance(enemyTurn(at(true)))).toBe(chance(enemyTurn(at(false))));
  });

  it('reports the style, weapon and the least armoured zone', () => {
    const rival = at(true).fighters.enemy;
    expect(scoutReport(rival, 'aggressor')).toEqual({ style: 'presses hard', weapon: rival.weapon?.family ?? 'bare hands', weakness: 'legs' });
    expect(scoutReport(rival, 'defender').style).toBe('waits and counters');
  });

  it('shows the rival’s first move as its AI decides it', () => {
    const s = at(true);
    const intent = rivalIntent(s, 'aggressor', 99);
    expect(intent).toBe(chooseAction({ ...s, active: 'enemy' }, 'aggressor', 99).action);
    expect(intentText('power')).toBe('a heavy blow');
    expect(intentText('feint_step')).toBe('Feint Step');
  });

  it('a win after scouting is a challenge in the Book', () => {
    const won = { ...at(true), winner: 'player' as const };
    expect(tallyDuel(won, []).scouted).toBe(true);
    expect(tallyDuel({ ...at(false), winner: 'player' as const }, []).scouted).toBe(false);
    expect(DUEL_CHALLENGES.find((c) => c.id === 'scouted')!.met(tallyDuel(won, []))).toBe(true);
  });
});
