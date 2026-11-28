/** How gear with rarity and affixes reads in the game (#342): the reward scroll, the backpack, the shop. Pure. */
import { describeAffix } from '../data/affixes';
import { readLootId } from '../core/lootId';
import type { RarityId } from '../core/lootId';
import { RARITIES } from '../core/items';
import { WEAPONS } from '../data/weapons';
import { gearItem, weaponBase } from './gearRules';

export interface LootView {
  readonly name: string;
  readonly rarity: RarityId;
  /** "Rare", for the label */
  readonly rarityLabel: string;
  /** the rarity's frame colour */
  readonly color: string;
  /** "+2 Might", "+6% block", … */
  readonly affixes: readonly string[];
  /** the piece's own number: "Armour 12", "Damage 9" */
  readonly stat: string;
  /** the shop picture of a weapon (assets/ui/weapons), if it is one */
  readonly image?: string;
}

export function lootView(id: string): LootView | undefined {
  const item = gearItem(id);
  if (!item) return undefined;
  const { rarity, affixes } = readLootId(id);
  const r = RARITIES.find((entry) => entry.id === rarity)!;
  const weapon = WEAPONS.find((w) => w.id === weaponBase(id));
  return {
    name: item.name, rarity, rarityLabel: r.label, color: r.frameColor,
    affixes: affixes.map(({ affix, value }) => describeAffix(affix, value)),
    stat: item.stat.split(' · ')[0],
    ...(weapon && { image: `ui/weapons/${weapon.family}${weapon.tier}.png` }),
  };
}
