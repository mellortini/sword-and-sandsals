import { describe, expect, it } from 'vitest';
import { sellItem } from '../core/shop';
import type { SavedCharacter } from '../core/save';
import { deserializeSave, serializeSave } from '../core/save';
import { resolveAttributes } from '../core/stats';
import { careerLoadout, gearItem, savedInventory, takeOff, wear } from './gearRules';
import { gearChange, lootView, wornAffixes } from './lootRules';

describe('gear with affixes in the game (#342)', () => {
  it('reads with its rarity, colour and affixes', () => {
    const view = lootView('helmet6|rare|ox2,hale10')!;
    expect(view).toMatchObject({ name: 'Iron Galea', rarity: 'rare', rarityLabel: 'Rare', affixes: ['+2 Vitality', '+10 health'] });
    expect(view.stat).toMatch(/^Armour \d+$/);
    expect(lootView('sword4|fine|keen4')!.image).toBe('ui/weapons/sword4.png');
    expect(gearItem('helmet6|rare|ox2,hale10')!.stat).toMatch(/^Armour \d+ · Rare · \+2 Vitality · \+10 health$/);
    expect(gearItem('helmet6')!.stat).toMatch(/^Armour \d+$/);
  });

  it('sells for its plain price times its rarity', () => {
    const customer = (id: string) => ({ gold: 0, attributes: { charm: 5 }, inventory: { backpack: [id], equipped: {} } });
    const plain = sellItem(customer('helmet6'), 'armourer', 'helmet6');
    const rare = sellItem(customer('helmet6|rare|ox2,hale10'), 'armourer', 'helmet6|rare|ox2,hale10');
    expect(plain.ok && rare.ok && rare.price).toBe(plain.ok ? Math.round(plain.price * 2.5) : -1);
    expect(sellItem(customer('helmet6^+2'), 'armourer', 'helmet6^+2').ok).toBe(false);
  });

  const hero: SavedCharacter = {
    name: 'Aelia', level: 12, experience: 0, gold: 0, attributes: resolveAttributes({ might: 9 }),
    look: { skin: 0, face: 0, hair: 0, hairColor: 0, beard: 0, helmet: 5, armor: 0, shoulders: 0, greaves: 0, boots: 0, weapon: 'gladius' },
    armourImprovements: { helmet: 2 },
    armourLoot: { helmet: 'fine|hale10' },
    inventory: ['helmet6|rare|ox2,hale10', 'boots4|fine|nimble6'],
  };

  it('keeps the affixes of worn armour through wearing, taking off and a save', () => {
    expect(savedInventory(hero).equipped.helmet).toBe('helmet5^+2|fine|hale10');
    const worn = wear(hero, 'helmet6|rare|ox2,hale10');
    if (!worn.ok) throw new Error('could not wear it');
    expect(worn.character.look.helmet).toBe(6);
    expect(worn.character.armourLoot).toEqual({ helmet: 'rare|ox2,hale10' });
    expect(worn.character.armourImprovements).toBeUndefined();
    expect(worn.character.inventory).toContain('helmet5^+2|fine|hale10');
    expect(careerLoadout(worn.character).loot?.attributes).toEqual({ vitality: 2 });
    const back = deserializeSave(serializeSave(worn.character));
    expect(back.ok && back.character.armourLoot).toEqual({ helmet: 'rare|ox2,hale10' });
    const off = takeOff(worn.character, 'helmet');
    expect(off.ok && off.character.armourLoot).toBeUndefined();
    expect(off.ok && off.character.inventory).toContain('helmet6|rare|ox2,hale10');
  });

  it('compares a pack piece with the one worn in its slot, and sums the worn affixes', () => {
    const helmet = gearChange(hero, 'helmet6|rare|ox2,hale10')!;
    expect(helmet.worn).toBe('Bronze Pot Helm +2');
    expect(helmet.changes.map((c) => [c.text, c.better])).toEqual(
      expect.arrayContaining([['+2 Vitality', true]]),
    );
    expect(helmet.changes.some((c) => c.text.includes('health'))).toBe(false);   // +10 against +10
    const boots = gearChange(hero, 'boots4|fine|nimble6')!;
    expect(boots.worn).toBeUndefined();
    expect(boots.changes.map((c) => c.text)).toEqual([expect.stringMatching(/^Armour \+\d+$/), '+6 evasion']);
    expect(wornAffixes(hero)).toEqual(['+10 health']);
  });

  it('tells when a piece completes or breaks the armour set (#349)', () => {
    const studded = { ...hero, armourImprovements: undefined, armourLoot: undefined,
      look: { ...hero.look, helmet: 4, armor: 4, shoulders: 4, greaves: 4, boots: 0 }, inventory: ['boots4', 'helmet6'] };
    expect(gearChange(studded, 'boots4')!.changes).toContainEqual({ text: 'Studded Hide 5/5: after a dodge, the next blow +15%', better: true });
    // four pieces stay three without the helmet: the bonus holds; three become two: it goes
    expect(gearChange(studded, 'helmet6')!.changes.some((c) => c.text.includes('Studded'))).toBe(false);
    const three = { ...studded, look: { ...studded.look, greaves: 0 } };
    expect(gearChange(three, 'helmet6')!.changes).toContainEqual({ text: 'loses Studded Hide: +5 evasion', better: false });
  });
});
