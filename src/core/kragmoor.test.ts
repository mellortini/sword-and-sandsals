import { describe, expect, it } from 'vitest';
import { createCombat, performAction } from './combat';
import { statusModifiers } from './status';
import { PULPPORT_LEAGUES } from '../data/leagues';
import { KRAGMOOR_LADDER, KRAFTMOOR_OPPONENTS, isKragmoorBout } from '../data/regions';
import { findWeapon } from '../data/weaponLookup';
import { championPrizeId } from '../ui/rewardRules';
import { leagueStandings, nextBout } from '../ui/leagueRules';
import type { SavedCharacter } from './save';

const soaked = (s: ReturnType<typeof createCombat>, side: 'player' | 'enemy') => s.fighters[side].statuses.some((x) => x.kind === 'soaked');

describe('Kragmoor (#67)', () => {
  it('rains all bout long: soaked again every turn, less armour and slower; a resistant fighter shrugs it off', () => {
    let s = createCombat(3, { position: 4, rain: true }, { position: 12, rain: true, statusResistances: { soaked: 100 } });
    // wet from the first turn
    expect(soaked(s, 'player')).toBe(true);
    for (let i = 0; i < 12 && s.winner === null; i++) {
      s = performAction(s, 'rest').state;
      if (s.active === 'player') expect(soaked(s, 'player')).toBe(true);
      expect(soaked(s, 'enemy')).toBe(false);
    }
    const wet = statusModifiers(s.fighters.player.statuses);
    expect(wet.armourMultiplier).toBeLessThan(1);
    expect(wet.movementMultiplier).toBeLessThan(1);
    // without rain nobody gets wet
    let dry = createCombat(3, { position: 4 }, { position: 12 });
    for (let i = 0; i < 6; i++) dry = performAction(dry, 'rest').state;
    expect(soaked(dry, 'player') || soaked(dry, 'enemy')).toBe(false);
  });

  it('is a sixth league that opens after Brackwater’s Legend champion, with a champion and his prize', () => {
    const all = Object.values(PULPPORT_LEAGUES).flat().map(({ id }) => id);
    const kragmoor = (wins: string[]) => leagueStandings({ leagueWins: wins } as SavedCharacter).find((s) => s.league.id === 'kragmoor')!;
    expect(kragmoor(all.slice(0, -1)).state).toBe('locked');
    expect(kragmoor(all).state).toBe('open');
    expect(nextBout({ leagueWins: all } as SavedCharacter)?.bout.id).toBe(KRAGMOOR_LADDER[0].id);
    const champion = KRAGMOOR_LADDER.at(-1)!;
    expect(champion.champion?.weapon.name).toBe('The Foreman’s Maul');
    expect(championPrizeId(champion.id)).toBe('foremans-maul');
    expect(findWeapon('foremans-maul')?.family).toBe('hammer');
    expect(isKragmoorBout(KRAGMOOR_LADDER[2].id)).toBe(true);
    expect(isKragmoorBout('bronze-champion')).toBe(false);
  });

  it('wears heavy armour and keeps no paper in its names', () => {
    for (const o of KRAFTMOOR_OPPONENTS) {
      expect(o.name).not.toMatch(/press|layer|card|pulp|paper|fold|crease/i);
      expect(o.setup.equipment?.armor).toBeGreaterThanOrEqual(8);
    }
  });
});
