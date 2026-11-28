/**
 * Which armour set the gladiator wears and what it gives (#349): the tier worn on most of the five armour slots, its
 * three-piece bonus from three pieces, its five-piece one too with all five. Pure.
 */
import { NO_SET_RULES, SET_BONUSES } from '../data/sets';
import type { SetBonus, SetRules } from '../data/sets';
import { SET_NAMES } from '../data/equipment';
import type { StatusKind } from './status';
import type { Attributes, EquipmentLoadout, FighterStats } from './types';

const ARMOUR_SLOTS = ['helmet', 'armor', 'shoulders', 'greaves', 'boots'] as const;

export interface WornSet {
  readonly tier: number;
  readonly name: string;
  /** how many of the five slots hold this set */
  readonly pieces: number;
  /** the bonuses in force: none below three pieces */
  readonly active: readonly SetBonus[];
  /** the next bonus to reach (at three, or at five pieces), if any */
  readonly next?: { readonly pieces: 3 | 5; readonly bonus: SetBonus };
}

/** the set most of the worn armour belongs to (the higher tier on a tie), or undefined without armour */
export function wornSet(loadout: Readonly<EquipmentLoadout> = {}): WornSet | undefined {
  const counts = new Map<number, number>();
  for (const slot of ARMOUR_SLOTS) {
    const tier = loadout[slot];
    if (tier) counts.set(tier, (counts.get(tier) ?? 0) + 1);
  }
  const [tier, pieces] = [...counts].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0] ?? [];
  const bonuses = tier ? SET_BONUSES[tier] : undefined;
  if (!tier || !pieces || !bonuses) return undefined;
  const active = pieces >= 5 ? [...bonuses] : pieces >= 3 ? [bonuses[0]] : [];
  const next = pieces < 3 ? { pieces: 3 as const, bonus: bonuses[0] } : pieces < 5 ? { pieces: 5 as const, bonus: bonuses[1] } : undefined;
  return { tier, name: SET_NAMES[tier - 1], pieces, active, ...(next && { next }) };
}

/** everything the worn set adds, summed over its active bonuses */
export interface SetTotals {
  readonly attributes: Partial<Attributes>;
  readonly stats: Partial<FighterStats>;
  readonly resistances: Partial<Record<StatusKind, number>>;
  readonly rules: SetRules;
}

export function setTotals(loadout?: Readonly<EquipmentLoadout>): SetTotals {
  const attributes: Partial<Record<keyof Attributes, number>> = {};
  const stats: Partial<Record<keyof FighterStats, number>> = {};
  const resistances: Partial<Record<StatusKind, number>> = {};
  const rules: Record<keyof SetRules, number> = { ...NO_SET_RULES };
  for (const bonus of wornSet(loadout)?.active ?? []) {
    for (const [k, v] of Object.entries(bonus.attributes ?? {})) attributes[k as keyof Attributes] = (attributes[k as keyof Attributes] ?? 0) + v;
    for (const [k, v] of Object.entries(bonus.stats ?? {})) stats[k as keyof FighterStats] = (stats[k as keyof FighterStats] ?? 0) + v;
    for (const [k, v] of Object.entries(bonus.resistances ?? {})) resistances[k as StatusKind] = (resistances[k as StatusKind] ?? 0) + v;
    for (const [k, v] of Object.entries(bonus.rules ?? {})) {
      const key = k as keyof SetRules;
      // the bouquet's heal is a multiplier, everything else adds up
      rules[key] = key === 'bouquetHeal' ? rules[key] * v : rules[key] + v;
    }
  }
  return { attributes, stats, resistances, rules };
}
