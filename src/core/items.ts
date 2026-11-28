import { AFFIXES, affixFits, affixValue, isRuleAffix } from '../data/affixes';
import type { GearKind } from '../data/affixes';
import type { Affix } from '../data/affixes';
import { ITEMS } from '../data/equipment';
import type { Item } from '../data/equipment';
import { WEAPONS } from '../data/weapons';
import type { Weapon } from '../data/weapons';
import { equipmentTotals } from './inventory';
import { writeLootId } from './lootId';
import { nextRandom } from './rng';
import type { EquipmentLoadout } from './types';

export const RARITIES = [
  { id: 'common', label: 'Common', frameColor: '#a9a298', cutoff: 65, affixCount: 0 },
  { id: 'fine', label: 'Fine', frameColor: '#8dbd72', cutoff: 88, affixCount: 1 },
  { id: 'rare', label: 'Rare', frameColor: '#71a6de', cutoff: 97, affixCount: 2 },
  { id: 'epic', label: 'Epic', frameColor: '#c28cdb', cutoff: 99.5, affixCount: 3 },
  { id: 'legendary', label: 'Legendary', frameColor: '#e4ad53', cutoff: 100, affixCount: 4 },
] as const;

type Rarity = (typeof RARITIES)[number]['id'];
type HitModifier = Extract<Affix['modifier'], { kind: 'on-hit' }>;

export interface LootItem {
  readonly base: Readonly<Item | Weapon>;
  readonly rarity: Rarity;
  readonly affixes: readonly Affix[];
}

/** `minRarity`: a champion's loot is never below it (#342) */
export function rollLoot(seed: number, level: number, minRarity: Rarity = 'common'): { item: LootItem; rngState: number } {
  if (!Number.isSafeInteger(seed)) throw new RangeError('Loot seed must be a safe integer.');
  if (!Number.isSafeInteger(level) || level < 1 || level > 60) throw new RangeError('Level must be from 1 to 60.');

  let rngState = seed >>> 0;
  const sample = () => {
    const next = nextRandom(rngState);
    rngState = next.state;
    return next.value;
  };

  const eligible = [...ITEMS, ...WEAPONS].filter((base) => base.minLevel <= level);
  const highestTier = Math.max(...eligible.map(({ tier }) => tier));
  const pool = eligible.filter(({ tier }) => tier >= highestTier - 1);
  const base = pool[Math.floor(sample() * pool.length)];
  // the percentile starts where the lowest allowed rarity starts, so a better rarity keeps its usual odds against the rest
  const floor = RARITIES.findIndex(({ id }) => id === minRarity);
  const low = floor > 0 ? RARITIES[floor - 1].cutoff : 0;
  const percentile = low + sample() * (100 - low);
  const rarity = RARITIES.find(({ cutoff }) => percentile < cutoff)!;

  const affixes = rollAffixes('family' in base ? 'weapon' : base.slot, rarity.id, sample);
  return { item: { base, rarity: rarity.id, affixes }, rngState };
}

/**
 * The affixes of a piece of this rarity (loot #342, the shops' daily special #353): as many as the rarity has, and on
 * an Epic piece half the time, on a Legendary one always, one of them is a rule (#356, docs/BUILDY.md 7.4).
 */
export function rollAffixes(kind: GearKind, rarity: Rarity, sample: () => number): Affix[] {
  const count = RARITIES.find(({ id }) => id === rarity)!.affixCount;
  const wantsRule = rarity === 'legendary' || (rarity === 'epic' && sample() < 0.5);
  const rules = wantsRule ? AFFIXES.filter((affix) => isRuleAffix(affix) && affixFits(affix, kind)) : [];
  const rule = rules.length ? rules[Math.floor(sample() * rules.length)] : undefined;
  const numbers = pickAffixes(kind, count - (rule ? 1 : 0), sample);
  return rule ? [...numbers, rule] : numbers;
}

/**
 * `count` different affixes (no rules) that may roll on this kind of gear, drawn with `sample`;
 * one affix of each effect per item (never Jagged and Tempered together).
 */
export function pickAffixes(kind: GearKind, count: number, sample: () => number): Affix[] {
  const candidates = AFFIXES.filter((affix) => affixFits(affix, kind) && !isRuleAffix(affix));
  const affixes: Affix[] = [];
  for (let i = 0; i < count && candidates.length; i++) {
    const [picked] = candidates.splice(Math.floor(sample() * candidates.length), 1);
    affixes.push(picked);
    for (let j = candidates.length - 1; j >= 0; j--) if (effectOf(candidates[j]) === effectOf(picked)) candidates.splice(j, 1);
  }
  return affixes;
}

const effectOf = ({ modifier: m }: Affix) =>
  (m.kind === 'attribute' || m.kind === 'stat' || m.kind === 'rule' ? `${m.kind}:${m.key}` : m.kind === 'on-hit' ? `hit:${m.status}` : m.kind);

/** the item id that carries this loot's rarity and affixes, values rolled for the item's tier (#339) */
export function lootItemId(loot: LootItem): string {
  return writeLootId(loot.base.id, loot.rarity, loot.affixes.map((affix) => ({ affix, value: affixValue(affix, loot.base.tier) })));
}

export function lootModifiers(loot: LootItem): { attack: number; armour: number; regeneration: number; onHit: readonly HitModifier[] } {
  const stats = { attack: 0, armour: 0, regeneration: 0, onHit: [] as HitModifier[] };
  for (const { modifier } of loot.affixes) {
    if (modifier.kind === 'on-hit') stats.onHit.push(modifier);
    else if (modifier.kind === 'attack' || modifier.kind === 'armour' || modifier.kind === 'regeneration') stats[modifier.kind] += modifier.value;
  }
  return stats;
}

export function lootArmourTotals(equipped: Partial<Record<Item['slot'], LootItem>>): {
  armour: number; weight: number; fullSet: boolean; regeneration: number;
} {
  const loadout: EquipmentLoadout = {};
  let extraArmour = 0;
  let regeneration = 0;
  for (const [slot, loot] of Object.entries(equipped)) {
    if (!loot || !('slot' in loot.base) || loot.base.slot !== slot) continue;
    loadout[loot.base.slot] = loot.base.tier;
    const modifiers = lootModifiers(loot);
    extraArmour += modifiers.armour;
    regeneration += modifiers.regeneration;
  }
  const totals = equipmentTotals(loadout);
  return { ...totals, armour: totals.armour + extraArmour, regeneration };
}
