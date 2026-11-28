import { describe, expect, it } from 'vitest';
import { NO_SET_RULES, SET_BONUSES } from '../data/sets';
import { createCombat, performAction } from './combat';
import { getFightReward } from './rewards';
import { setTotals, wornSet } from './sets';
import { deriveStats, resolveAttributes } from './stats';
import type { CombatState, EquipmentLoadout, FighterSetup } from './types';

const full = (tier: number): EquipmentLoadout => ({ helmet: tier, armor: tier, shoulders: tier, greaves: tier, boots: tier });
const pieces = (tier: number, n: number): EquipmentLoadout =>
  Object.fromEntries((['helmet', 'armor', 'shoulders', 'greaves', 'boots'] as const).slice(0, n).map((slot) => [slot, tier]));

describe('armour set bonuses (#349)', () => {
  it('has a three- and a five-piece bonus for each of the ten sets', () => {
    for (let tier = 1; tier <= 10; tier++) {
      expect(SET_BONUSES[tier]).toHaveLength(2);
      expect(SET_BONUSES[tier].every((b) => b.text.length > 0)).toBe(true);
    }
  });

  it('counts the pieces of the set worn most, and turns its bonuses on at three and five', () => {
    expect(wornSet({})).toBeUndefined();
    expect(wornSet(pieces(4, 2))).toMatchObject({ tier: 4, pieces: 2, active: [], next: { pieces: 3 } });
    expect(wornSet(pieces(4, 3))).toMatchObject({ tier: 4, name: 'Studded Hide', pieces: 3, active: [SET_BONUSES[4][0]], next: { pieces: 5 } });
    expect(wornSet(full(4))?.active).toEqual(SET_BONUSES[4]);
    expect(wornSet(full(4))?.next).toBeUndefined();
    // three of one set and two of another: the three count
    expect(wornSet({ ...pieces(6, 3), greaves: 7, boots: 7 })?.tier).toBe(6);
  });

  it('adds the three-piece bonus to the stats everywhere stats are shown', () => {
    const base = resolveAttributes();
    expect(deriveStats(base, pieces(4, 3)).evasionBonus).toBe(deriveStats(base, pieces(4, 2)).evasionBonus + 5);
    expect(deriveStats(base, pieces(2, 3)).evasionBonus).toBe(deriveStats(base, pieces(2, 2)).evasionBonus + 2);   // +1 Agility
    expect(setTotals(full(10)).rules).toMatchObject({ crowdBonus: 10, bouquetHeal: 2 });
    expect(setTotals(pieces(10, 4)).rules).toMatchObject({ crowdBonus: 10, bouquetHeal: 1 });
    expect(setTotals({}).rules).toEqual(NO_SET_RULES);
  });

  it('gives a full set its rule in the bout', () => {
    const fighter = (equipment: EquipmentLoadout) => createCombat(1, { equipment }, {}).fighters.player;
    expect(fighter(full(2)).skillRules.moveDiscount).toBe(1);
    expect(fighter(full(6)).statusResistances.torn).toBe(50);
    expect(fighter(full(1)).crowd.favour).toBe(fighter({}).crowd.favour + 15);
    expect(fighter(pieces(8, 4)).setRules).toBeUndefined();
    expect(fighter(full(8)).setRules?.steadfast).toBe(1);
  });

  it('heals the Padded Linen every turn', () => {
    let state = createCombat(5, { equipment: full(3), health: 20, position: 2 }, { position: 18 });
    const start = state.fighters.player.health;
    for (const action of ['rest', 'rest'] as const) {
      const r = performAction(state, action);
      if (!r.ok) throw new Error('rest refused');
      state = r.state;
    }
    expect(state.active).toBe('player');
    expect(state.fighters.player.health).toBe(start + 1);
  });

  it('keeps the Legion Plate on its feet under a charge', () => {
    const knocked = (enemy: FighterSetup) => {
      for (let seed = 1; seed < 200; seed++) {
        const r = performAction(createCombat(seed, { position: 4, attributes: { precision: 60, might: 30 } }, { ...enemy, position: 12 }), 'charge');
        if (!r.ok) throw new Error('charge refused');
        const hit = r.events.some((e) => e.type === 'attack' && e.damage > 0);
        if (hit) return r.events.some((e) => e.type === 'move' && e.kind === 'knockback');
      }
      throw new Error('no charge landed');
    };
    expect(knocked({})).toBe(true);
    expect(knocked({ equipment: full(8) })).toBe(false);
  });

  it('tears with every critical of the Chain Veteran', () => {
    for (let seed = 1; seed < 400; seed++) {
      const r = performAction(createCombat(seed, { position: 4, equipment: full(7), attributes: { precision: 60 } }, { position: 5, health: 400, attributes: { vitality: 80 } }), 'normal');
      if (!r.ok) throw new Error('attack refused');
      const attack = r.events.find((e) => e.type === 'attack');
      if (attack?.type !== 'attack' || !attack.crit || !attack.damage) continue;
      expect(r.state.fighters.enemy.statuses.some((s) => s.kind === 'torn')).toBe(true);
      return;
    }
    throw new Error('no critical landed');
  });

  it('pays the Beggar more gold and makes the crowd roar louder for the Champion', () => {
    const finished = performAction(createCombat(1, { position: 4, attributes: { might: 2_000, precision: 100 } }, { position: 5 }), 'normal').state;
    const withRules = (rules: Partial<typeof NO_SET_RULES>): CombatState => ({
      ...finished, fighters: { ...finished.fighters, player: { ...finished.fighters.player, setRules: { ...NO_SET_RULES, ...rules } } },
    });
    const plain = getFightReward(finished, 'x')!.gold;
    expect(getFightReward(withRules({ goldBonus: 10 }), 'x')!.gold).toBe(Math.round(plain * 1.1));

    const taunt = (equipment: EquipmentLoadout) => {
      const state = createCombat(3, { position: 2, equipment }, { position: 18 });
      const r = performAction(state, 'taunt');
      if (!r.ok) throw new Error('taunt refused');
      return r.state.fighters.player.crowd.favour - state.fighters.player.crowd.favour;
    };
    const gain = taunt(pieces(9, 2));
    expect(gain).toBeGreaterThan(0);
    expect(taunt(pieces(9, 3))).toBe(Math.round(gain * 1.05));
  });
});
