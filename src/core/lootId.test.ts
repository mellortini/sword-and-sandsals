import { describe, expect, it } from 'vitest';
import { AFFIXES, affixFits, affixScale, affixValue, findAffix } from '../data/affixes';
import { findShield } from '../data/shields';
import { createCombat } from './combat';
import { equipmentLoadout } from './inventory';
import { lootItemId, rollLoot } from './items';
import { lootBonus, readLootId, stripLoot, writeLootId } from './lootId';
import { deriveStats, resolveAttributes } from './stats';
import { combatWeapon } from './weapons';
import { readForgedItem } from './forge';

const a = (id: string) => findAffix(id)!;

describe('gear with affixes (#339)', () => {
  it('writes and reads the rarity and affixes outside the forge and the enchantment', () => {
    const id = writeLootId('sword7^+2~fire~2', 'rare', [{ affix: a('keen'), value: 6 }, { affix: a('bull'), value: 3 }]);
    expect(id).toBe('sword7^+2~fire~2|rare|keen6,bull3');
    const back = readLootId(id);
    expect(back.id).toBe('sword7^+2~fire~2');
    expect(back.rarity).toBe('rare');
    expect(back.affixes.map(({ affix, value }) => [affix.id, value])).toEqual([['keen', 6], ['bull', 3]]);
    // the forge and the enchanter still see their own parts
    expect(readForgedItem(id)).toMatchObject({ baseId: 'sword7', level: 2, enchantment: { element: 'fire', power: 2 } });
    expect(combatWeapon(id)).toMatchObject({ family: 'sword', tier: 7 });
  });

  it('keeps old ids as plain common items and ignores what it does not know', () => {
    expect(readLootId('armor5')).toEqual({ id: 'armor5', rarity: 'common', affixes: [] });
    expect(writeLootId('armor5', 'common', [])).toBe('armor5');
    expect(readLootId('armor5|shiny|bull2').id).toBe('armor5|shiny|bull2');
    expect(readLootId('armor5|fine|nosuch4,ox2').affixes.map(({ affix }) => affix.id)).toEqual(['ox']);
    expect(stripLoot('shield4|fine|steady6')).toBe('shield4');
    expect(findShield('shield4|fine|steady6')?.tier).toBe(4);
  });

  it('grows with the tier and rolls only where it fits', () => {
    expect([1, 3, 4, 5, 6, 8, 9, 10].map(affixScale)).toEqual([1, 1, 1, 2, 2, 2, 3, 3]);
    expect(affixValue(a('bull'), 10)).toBe(3);
    expect(affixValue(a('steady'), 5)).toBe(6);
    // flat damage and armour grow a point a step (balance #358), regeneration does not
    expect([1, 5, 9].map((t) => affixValue(a('jagged'), t))).toEqual([1, 2, 3]);
    expect(affixValue(a('glued'), 9)).toBe(1);
    expect(affixFits(a('keen'), 'weapon')).toBe(true);
    expect(affixFits(a('keen'), 'boots')).toBe(false);
    expect(affixFits(a('ox'), 'helmet')).toBe(true);
    expect(affixFits(a('jagged'), 'armor')).toBe(false);
    expect(new Set(AFFIXES.map(({ id }) => id)).size).toBe(AFFIXES.length);
    for (let seed = 0; seed < 300; seed++) {
      const { item } = rollLoot(seed * 977, 40);
      const back = readLootId(lootItemId(item));
      expect(back.affixes.map(({ affix }) => affix.id)).toEqual(item.affixes.map(({ id }) => id));
      expect(back.rarity).toBe(item.affixes.length ? item.rarity : 'common');
    }
  });

  it('adds the worn affixes to the attributes and the stats of a fighter', () => {
    const equipped = { armor: 'armor9|epic|ox4,hale20', boots: 'boots4|fine|nimble6', weapon: 'sword5|rare|bull2,keen4' };
    const loadout = equipmentLoadout(equipped);
    expect(loadout.armor).toBe(9);
    expect(loadout.loot).toEqual({ attributes: { vitality: 4, might: 2 }, stats: { maxHealth: 20, evasionBonus: 6, criticalChance: 4 } });

    const plain = deriveStats(resolveAttributes(), equipmentLoadout({ armor: 'armor9', boots: 'boots4', weapon: 'sword5' }));
    const geared = deriveStats(resolveAttributes(), loadout);
    expect(geared.maxHealth).toBe(plain.maxHealth + 4 * 6 + 20);
    expect(geared.evasionBonus).toBe(plain.evasionBonus + 6);
    expect(geared.criticalChance).toBe(plain.criticalChance + 4);
    expect(geared.attackPower).toBe(plain.attackPower + 2);

    const fighter = createCombat(1, { equipment: loadout }, {}).fighters.player;
    expect(fighter.attributes.might).toBe(resolveAttributes().might + 2);
    expect(fighter.stats.maxHealth).toBe(geared.maxHealth);
    expect(fighter.health).toBe(geared.maxHealth);
    expect(lootBonus(['armor5', undefined])).toBeUndefined();
  });
});
