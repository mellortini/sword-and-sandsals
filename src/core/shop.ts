import { ITEMS } from '../data/equipment';
import type { Item } from '../data/equipment';
import { WEAPONS } from '../data/weapons';
import type { Weapon } from '../data/weapons';
import { SHIELDS } from '../data/shields';
import type { Shield } from '../data/shields';
import { readWeaponEnchantment } from './enchant';
import { readForgedItem } from './forge';
import type { Inventory } from './inventory';
import { LEAGUE_MAX_TIER } from './leagues';
import type { League } from './leagues';
import { shopDiscount } from './stats';
import type { Attributes } from './types';
import { RARITY_PRICE, readLootId, writeLootId } from './lootId';
import { RARITIES, pickAffixes } from './items';
import { nextRandom } from './rng';
import { affixValue } from '../data/affixes';

export type Shop = 'armourer' | 'weaponsmith';
export type ShopItem = Readonly<Item> | Weapon | Shield;

export interface ShopCustomer {
  readonly gold: number;
  readonly attributes: Pick<Attributes, 'charm'>;
  readonly inventory: Inventory;
}

type Transaction =
  | { ok: true; customer: ShopCustomer; price: number }
  | { ok: false; customer: ShopCustomer; reason: 'not-stocked' | 'already-owned' | 'insufficient-gold' | 'not-owned' | 'wrong-shop' | 'gold-limit' };

// the armourer sells shields (#273) next to the armour of the same tier
const CATALOGUE: Readonly<Record<Shop, readonly ShopItem[]>> = { armourer: [...ITEMS, ...SHIELDS], weaponsmith: WEAPONS };

export function shopPrices(item: ShopItem, charm: number): { buy: number; sell: number } {
  return { buy: Math.ceil(item.price * (100 - shopDiscount(charm)) / 100), sell: Math.floor(item.price * 30 / 100) };
}

export function getShopStock(shop: Shop, league: League): readonly ShopItem[] {
  return CATALOGUE[shop].filter((item) => item.tier <= LEAGUE_MAX_TIER[league]);
}

/** the catalogue id under a forged or enchanted one: `sword3^+2~fire~1` -> `sword3` */
const plainId = (id: string) => {
  const unenchanted = readWeaponEnchantment(id).baseId ?? id;
  return readForgedItem(unenchanted).baseId ?? unenchanted;
};

/** worn or in the pack, upgraded and enchanted copies included */
export function ownsItem(inventory: Inventory, id: string): boolean {
  return [...inventory.backpack, ...Object.values(inventory.equipped)].some((held) => plainId(held) === id);
}

export function buyItem(customer: ShopCustomer, shop: Shop, league: League, id: string): Transaction {
  const item = getShopStock(shop, league).find((entry) => entry.id === id);
  if (!item) return { ok: false, customer, reason: 'not-stocked' };
  // one of each: a second copy would only waste the gold
  if (ownsItem(customer.inventory, id)) return { ok: false, customer, reason: 'already-owned' };
  const price = shopPrices(item, customer.attributes.charm).buy;
  if (customer.gold < price) return { ok: false, customer, reason: 'insufficient-gold' };

  const inventory = { ...customer.inventory, backpack: [...customer.inventory.backpack, id] };
  return { ok: true, customer: { ...customer, gold: customer.gold - price, inventory }, price };
}

export function sellItem(customer: ShopCustomer, shop: Shop, id: string): Transaction {
  const index = customer.inventory.backpack.indexOf(id);
  if (index === -1) return { ok: false, customer, reason: 'not-owned' };
  // gear with affixes (#342) sells as its plain piece, times its rarity; forged and enchanted pieces still do not sell
  const loot = readLootId(id);
  const item = CATALOGUE[shop].find((entry) => entry.id === loot.id);
  if (!item) return { ok: false, customer, reason: 'wrong-shop' };

  const price = Math.round(shopPrices(item, customer.attributes.charm).sell * RARITY_PRICE[loot.rarity]);
  const gold = customer.gold + price;
  if (!Number.isSafeInteger(gold)) return { ok: false, customer, reason: 'gold-limit' };

  const backpack = customer.inventory.backpack.slice();
  backpack.splice(index, 1);
  const inventory = { ...customer.inventory, backpack };
  return { ok: true, customer: { ...customer, gold, inventory }, price };
}

// ------------------------------------------------------------------ the daily special (#353, docs/BUILDY.md 7.1)

/** what a daily special costs, times the plain piece's buying price */
export const SPECIAL_MARKUP: Readonly<Record<'fine' | 'rare' | 'epic', number>> = { fine: 1.5, rare: 2.5, epic: 4 };

export interface DailySpecial {
  /** the item id, rarity and affixes included */
  readonly id: string;
  readonly base: ShopItem;
  readonly rarity: keyof typeof SPECIAL_MARKUP;
}

/**
 * The one piece with affixes a shop has today: from the league's stock, among the two best tiers the gladiator may
 * already use, Fine (60%), Rare (30%) or Epic (10%). Seeded by the shop and the day, so it stays the same all day,
 * whoever asks, and changes overnight.
 */
export function dailySpecial(shop: Shop, league: League, day: number, level: number): DailySpecial | undefined {
  const usable = getShopStock(shop, league).filter((item) => item.minLevel <= level);
  if (!usable.length) return undefined;
  const top = Math.max(...usable.map(({ tier }) => tier));
  const pool = usable.filter(({ tier }) => tier >= top - 1);
  let state = (Math.imul(day >>> 0, 2654435761) ^ (shop === 'armourer' ? 0x5bd1e995 : 0x1b873593)) >>> 0;
  const sample = () => {
    const next = nextRandom(state);
    state = next.state;
    return next.value;
  };
  const base = pool[Math.floor(sample() * pool.length)];
  const r = sample();
  const rarity = r < 0.6 ? 'fine' : r < 0.9 ? 'rare' : 'epic';
  const kind = 'family' in base ? 'weapon' : 'health' in base ? 'shield' : base.slot;
  const count = RARITIES.find(({ id }) => id === rarity)!.affixCount;
  const affixes = pickAffixes(kind, count, sample).map((affix) => ({ affix, value: affixValue(affix, base.tier) }));
  return { id: writeLootId(base.id, rarity, affixes), base, rarity };
}

/** what the special costs this customer */
export function specialPrice(special: DailySpecial, charm: number): number {
  return Math.round(shopPrices(special.base, charm).buy * SPECIAL_MARKUP[special.rarity]);
}

/** buys today's special; only that exact piece counts as owned, so a plain copy of the same base does not block it */
export function buyDailySpecial(customer: ShopCustomer, shop: Shop, league: League, day: number, level: number): Transaction {
  const special = dailySpecial(shop, league, day, level);
  if (!special) return { ok: false, customer, reason: 'not-stocked' };
  const { backpack, equipped } = customer.inventory;
  if ([...backpack, ...Object.values(equipped)].includes(special.id)) return { ok: false, customer, reason: 'already-owned' };
  const price = specialPrice(special, customer.attributes.charm);
  if (customer.gold < price) return { ok: false, customer, reason: 'insufficient-gold' };
  const inventory = { ...customer.inventory, backpack: [...backpack, special.id] };
  return { ok: true, customer: { ...customer, gold: customer.gold - price, inventory }, price };
}
