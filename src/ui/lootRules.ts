/** How gear with rarity and affixes reads in the game (#342): the reward scroll, the backpack, the shop. Pure. */
import { describeAffix, isRuleAffix } from '../data/affixes';
import { readLootId } from '../core/lootId';
import type { RarityId } from '../core/lootId';
import { RARITIES } from '../core/items';
import { WEAPONS } from '../data/weapons';
import type { SavedCharacter } from '../core/save';
import type { Affix } from '../data/affixes';
import { careerLoadout, gearItem, savedInventory, weaponBase, wear } from './gearRules';
import { wornSet } from '../core/sets';

export interface LootView {
  readonly name: string;
  readonly rarity: RarityId;
  /** "Rare", for the label */
  readonly rarityLabel: string;
  /** the rarity's frame colour */
  readonly color: string;
  /** "+2 Might", "+6% block", … */
  readonly affixes: readonly string[];
  /** an Epic or Legendary piece's rule (#356): "Iron Skin: the first blow …" */
  readonly rule?: string;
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
    affixes: affixes.filter(({ affix }) => !isRuleAffix(affix)).map(({ affix, value }) => describeAffix(affix, value)),
    ...(affixes.some(({ affix }) => isRuleAffix(affix)) && { rule: affixes.filter(({ affix }) => isRuleAffix(affix)).map(({ affix }) => describeAffix(affix, 1))[0] }),
    stat: item.stat.split(' · ')[0],
    ...(weapon && { image: `ui/weapons/${weapon.family}${weapon.tier}.png` }),
  };
}

/** "+2 Might" for a gain, "−2 Might" for a loss */
function signed(affix: Affix, delta: number): string {
  if (isRuleAffix(affix)) return `${delta < 0 ? 'loses ' : ''}${describeAffix(affix, 1)}`;
  return describeAffix(affix, Math.abs(delta)).replace(/^\+/, delta < 0 ? '−' : '+');
}

export interface GearChange {
  readonly text: string;
  readonly better: boolean;
}

/**
 * What wearing `id` would change against what is worn in its slot now (#346): the piece's own number (armour, damage,
 * shield health) and every affix, gained or lost. Empty when nothing would change; undefined for something not wearable.
 */
export function gearChange(character: SavedCharacter, id: string): { worn?: string; changes: GearChange[] } | undefined {
  const offer = gearItem(id);
  if (!offer) return undefined;
  const wornId = savedInventory(character).equipped[offer.slot === 'hand' ? 'weapon' : offer.slot];
  const worn = wornId === undefined ? undefined : gearItem(wornId);
  const number = (stat: string) => Number(/-?\d+/.exec(stat)?.[0] ?? 0);
  const changes: GearChange[] = [];
  const base = number(offer.stat) - (worn ? number(worn.stat) : 0);
  if (base) changes.push({ text: `${offer.stat.split(' ')[0]} ${base > 0 ? '+' : '−'}${Math.abs(base)}`, better: base > 0 });
  const sums = new Map<string, { affix: Affix; delta: number }>();
  for (const [from, sign] of [[id, 1], [wornId, -1]] as const) {
    for (const { affix, value } of readLootId(from).affixes) {
      const entry = sums.get(affix.id) ?? { affix, delta: 0 };
      entry.delta += sign * value;
      sums.set(affix.id, entry);
    }
  }
  for (const { affix, delta } of sums.values()) if (delta) changes.push({ text: signed(affix, delta), better: delta > 0 });
  // the armour set (#349): a bonus the piece would turn on or off
  const after = wear(character, id);
  if (after.ok) {
    const before = wornSet(careerLoadout(character));
    const now = wornSet(careerLoadout(after.character));
    const on = (s?: typeof now) => new Set((s?.active ?? []).map((b) => b.text));
    for (const text of on(now)) if (!on(before).has(text)) changes.push({ text: `${now!.name} ${now!.pieces}/5: ${text}`, better: true });
    for (const text of on(before)) if (!on(now).has(text)) changes.push({ text: `loses ${before!.name}: ${text}`, better: false });
  }
  return { worn: worn?.name, changes };
}

/** everything the worn gear's affixes add, one line per affix kind ("+3 Might", "+6% block") */
export function wornAffixes(character: SavedCharacter): string[] {
  const sums = new Map<string, { affix: Affix; value: number }>();
  for (const id of Object.values(savedInventory(character).equipped)) {
    for (const { affix, value } of readLootId(id).affixes) {
      const entry = sums.get(affix.id) ?? { affix, value: 0 };
      entry.value += value;
      sums.set(affix.id, entry);
    }
  }
  return [...sums.values()].map(({ affix, value }) => describeAffix(affix, isRuleAffix(affix) ? 1 : value));
}
