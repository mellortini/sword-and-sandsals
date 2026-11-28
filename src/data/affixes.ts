import type { StatusKind } from '../core/status';
import type { Attributes, FighterStats } from '../core/types';
import type { EquipSlot } from '../rig/PaperRig';

/** what a piece of gear is, for where an affix may roll (docs/BUILDY.md 7.3) */
export type GearKind = EquipSlot | 'weapon' | 'shield';

type StatModifier = { readonly kind: 'attack' | 'armour' | 'regeneration'; readonly value: number };
type HitModifier = { readonly kind: 'on-hit'; readonly status: StatusKind; readonly chance: number };
/** + `perTier` × the item's tier scale (affixScale: 1, 2, 3, 4) to an attribute (#339) */
type AttributeModifier = { readonly kind: 'attribute'; readonly key: keyof Attributes; readonly perTier: number };
/** the fighter stats an affix may raise (#339) */
export type AffixStat = Extract<keyof FighterStats, 'criticalChance' | 'blockChance' | 'evasionBonus' | 'maxHealth' | 'maxEnergy'>;
type FighterStatModifier = { readonly kind: 'stat'; readonly key: AffixStat; readonly perTier: number };

/** the rules gear may carry (#356, docs/BUILDY.md 7.4): only on Epic and Legendary pieces, one at most */
export const GEAR_RULES = [
  'stunning_blows', 'third_time_lucky', 'butchers_due', 'thirsty_edge', 'mending_guard', 'spiked_rim',
  'last_stand', 'coiled_spring', 'featherstep', 'showboat', 'iron_skin', 'sore_loser',
] as const;
export type GearRule = (typeof GEAR_RULES)[number];
type RuleModifier = { readonly kind: 'rule'; readonly key: GearRule; readonly text: string };

export interface Affix {
  readonly id: string;
  readonly label: string;
  /** weapons or armour (the old split, kept by the first affixes) */
  readonly fits: 'weapon' | 'armour' | 'any';
  /** the only kinds of gear it rolls on; none = everything `fits` allows */
  readonly slots?: readonly GearKind[];
  readonly modifier: StatModifier | HitModifier | AttributeModifier | FighterStatModifier | RuleModifier;
}

const ARMOUR: readonly GearKind[] = ['helmet', 'armor', 'shoulders', 'greaves', 'boots'];
const attribute = (id: string, label: string, key: keyof Attributes, slots?: readonly GearKind[]): Affix =>
  ({ id, label, fits: 'any', ...(slots && { slots }), modifier: { kind: 'attribute', key, perTier: 1 } });
const rule = (id: string, label: string, key: GearRule, text: string, slots: readonly GearKind[]): Affix =>
  ({ id, label, fits: 'any', slots, modifier: { kind: 'rule', key, text } });
const stat = (id: string, label: string, key: AffixStat, perTier: number, slots: readonly GearKind[]): Affix =>
  ({ id, label, fits: 'any', slots, modifier: { kind: 'stat', key, perTier } });

export const AFFIXES: readonly Affix[] = [
  // balance #358: flat damage and armour start small and grow a point per tier scale step (affixValue)
  { id: 'jagged', label: 'Jagged', fits: 'weapon', modifier: { kind: 'attack', value: 1 } },
  { id: 'tempered', label: 'Tempered', fits: 'weapon', modifier: { kind: 'attack', value: 2 } },
  { id: 'kindling', label: 'of Kindling', fits: 'weapon', modifier: { kind: 'on-hit', status: 'burning', chance: 15 } },
  { id: 'tearing', label: 'of Bleeding', fits: 'weapon', modifier: { kind: 'on-hit', status: 'torn', chance: 15 } },
  { id: 'glued', label: 'Salved', fits: 'armour', modifier: { kind: 'regeneration', value: 1 } },
  { id: 'reinforced', label: 'Reinforced', fits: 'armour', modifier: { kind: 'armour', value: 1 } },
  { id: 'laminated', label: 'Laminated', fits: 'armour', modifier: { kind: 'armour', value: 2 } },
  { id: 'mending', label: 'of Mending', fits: 'armour', modifier: { kind: 'regeneration', value: 1 } },
  // #339: attributes and fighter stats, growing with the item's tier
  attribute('bull', 'of the Bull', 'might'),
  attribute('cat', 'of the Cat', 'agility'),
  attribute('hawk', 'of the Hawk', 'precision'),
  attribute('tortoise', 'of the Tortoise', 'guard', [...ARMOUR, 'shield']),
  attribute('ox', 'of the Ox', 'vitality', ARMOUR),
  attribute('mule', 'of the Mule', 'stamina', ARMOUR),
  attribute('herald', 'of the Herald', 'charm', ['helmet', 'armor']),
  attribute('scribe', 'of the Scribe', 'arcana', ['helmet', 'weapon']),
  stat('keen', 'Keen', 'criticalChance', 2, ['weapon']),
  stat('steady', 'Steady', 'blockChance', 3, ['shield', 'shoulders']),
  stat('nimble', 'Nimble', 'evasionBonus', 3, ['boots', 'greaves']),
  stat('hale', 'Hale', 'maxHealth', 5, ['armor', 'helmet']),
  stat('tireless', 'Tireless', 'maxEnergy', 3, ['boots', 'armor']),
  // #356: rules, only on Epic and Legendary pieces (loot and the daily special roll them apart from the rest)
  rule('stunning', 'Stunning Blows', 'stunning_blows', 'a critical blow stuns', ['weapon']),
  rule('third', 'Third Time Lucky', 'third_time_lucky', 'every third hit in a row is critical', ['weapon']),
  rule('butcher', "Butcher's Due", 'butchers_due', 'felling the opponent heals 25% of your health', ['weapon']),
  rule('thirsty', 'Thirsty Edge', 'thirsty_edge', '10% of the damage you deal heals you', ['weapon']),
  rule('mending-guard', 'Mending Guard', 'mending_guard', 'a successful block heals 4', ['shield', 'shoulders']),
  rule('spiked', 'Spiked Rim', 'spiked_rim', 'a block returns 30% of the blow to the attacker', ['shield']),
  rule('last-stand', 'Last Stand', 'last_stand', 'below 30% health, +25% damage', ['armor']),
  rule('coiled', 'Coiled Spring', 'coiled_spring', 'after a step back, the next blow +20%', ['boots', 'greaves']),
  rule('featherstep', 'Featherstep', 'featherstep', 'jumping costs no energy', ['boots']),
  rule('showboat', 'Showboat', 'showboat', 'a taunt restores 4 energy', ['helmet']),
  rule('iron-skin', 'Iron Skin', 'iron_skin', 'the first blow that lands on you in a bout does half damage', ['armor']),
  rule('sore-loser', 'Sore Loser', 'sore_loser', 'a critical blow on you tears the attacker', ['armor', 'helmet']),
];

export const isRuleAffix = (affix: Affix) => affix.modifier.kind === 'rule';

export function findAffix(id: string): Affix | undefined {
  return AFFIXES.find((affix) => affix.id === id);
}

/** can this affix roll on that kind of gear? */
export function affixFits(affix: Affix, kind: GearKind): boolean {
  if (affix.slots) return affix.slots.includes(kind);
  if (affix.fits === 'weapon') return kind === 'weapon';
  if (affix.fits === 'armour') return kind !== 'weapon' && kind !== 'shield';
  return true;
}

/** how much an item's tier multiplies a growing affix: tiers 1-4 ×1, 5-8 ×2, 9-10 ×3 (balance #358) */
export function affixScale(tier: number): number {
  return tier >= 9 ? 3 : tier >= 5 ? 2 : 1;
}

const ATTRIBUTE_NAMES: Record<keyof Attributes, string> = {
  might: 'Might', agility: 'Agility', precision: 'Precision', guard: 'Guard', vitality: 'Vitality', stamina: 'Stamina', charm: 'Charm', arcana: 'Arcana',
};
const STAT_TEXT: Record<AffixStat, (v: number) => string> = {
  criticalChance: (v) => `+${v}% critical`, blockChance: (v) => `+${v}% block`, evasionBonus: (v) => `+${v} evasion`,
  maxHealth: (v) => `+${v} health`, maxEnergy: (v) => `+${v} energy`,
};

/** what an affix with this value does, in a few words for the game ("+2 Might", "+6% block") */
export function describeAffix(affix: Affix, value: number): string {
  const m = affix.modifier;
  switch (m.kind) {
    case 'attribute': return `+${value} ${ATTRIBUTE_NAMES[m.key]}`;
    case 'stat': return STAT_TEXT[m.key](value);
    case 'attack': return `+${value} damage`;
    case 'armour': return `+${value} armour`;
    case 'regeneration': return `+${value} health regeneration`;
    case 'on-hit': return `${value}% chance to cause ${m.status}`;
    case 'rule': return `${affix.label}: ${m.text}`;
  }
}

/** the value an affix rolls with on an item of this tier */
export function affixValue(affix: Affix, tier: number): number {
  const m = affix.modifier;
  if (m.kind === 'attribute' || m.kind === 'stat') return m.perTier * affixScale(tier);
  if (m.kind === 'rule') return 1;
  if (m.kind === 'on-hit') return m.chance;
  // damage and armour grow a point per scale step; regeneration stays as it is (a point a turn is plenty)
  return m.kind === 'regeneration' ? m.value : m.value + affixScale(tier) - 1;
}
