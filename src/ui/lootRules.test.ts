import { describe, expect, it } from 'vitest';
import { sellItem } from '../core/shop';
import { gearItem } from './gearRules';
import { lootView } from './lootRules';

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
});
