import { describe, expect, it } from 'vitest';
import { readLootId } from './lootId';
import { SPECIAL_MARKUP, buyDailySpecial, dailySpecial, getShopStock, shopPrices, specialPrice } from './shop';

describe("the shops' daily special (#353)", () => {
  it('stays the same all day, changes over the days, and differs between the two shops', () => {
    expect(dailySpecial('armourer', 'gold', 7, 12)).toEqual(dailySpecial('armourer', 'gold', 7, 12));
    const week = new Set(Array.from({ length: 14 }, (_, d) => dailySpecial('armourer', 'gold', d + 1, 12)!.id));
    expect(week.size).toBeGreaterThan(8);
    expect(dailySpecial('weaponsmith', 'gold', 7, 12)!.id).not.toBe(dailySpecial('armourer', 'gold', 7, 12)!.id);
  });

  it('is a piece of the league the gladiator can already use, Fine to Epic, with fitting affixes', () => {
    const seen = new Set<string>();
    for (let day = 1; day <= 300; day++) {
      for (const shop of ['armourer', 'weaponsmith'] as const) {
        const special = dailySpecial(shop, 'silver', day, 6)!;
        const loot = readLootId(special.id);
        seen.add(special.rarity);
        expect(loot.rarity).toBe(special.rarity);
        expect(loot.affixes.length).toBeGreaterThanOrEqual(1);
        expect(special.base.minLevel).toBeLessThanOrEqual(6);
        expect(getShopStock(shop, 'silver')).toContain(special.base);
      }
    }
    expect([...seen].sort()).toEqual(['epic', 'fine', 'rare']);
  });

  it('costs the plain price times its rarity and sells only once', () => {
    const special = dailySpecial('armourer', 'gold', 3, 12)!;
    const price = specialPrice(special, 5);
    expect(price).toBe(Math.round(shopPrices(special.base, 5).buy * SPECIAL_MARKUP[special.rarity]));
    const customer = { gold: price, attributes: { charm: 5 }, inventory: { backpack: [special.base.id], equipped: {} } };
    const bought = buyDailySpecial(customer, 'armourer', 'gold', 3, 12);
    expect(bought.ok && bought.customer.inventory.backpack).toEqual([special.base.id, special.id]);
    expect(bought.ok && bought.customer.gold).toBe(0);
    expect(buyDailySpecial(bought.customer, 'armourer', 'gold', 3, 12)).toMatchObject({ ok: false, reason: 'already-owned' });
    expect(buyDailySpecial({ ...customer, gold: price - 1 }, 'armourer', 'gold', 3, 12)).toMatchObject({ ok: false, reason: 'insufficient-gold' });
  });
});
