/**
 * Gear with affixes (#339, docs/BUILDY.md 7): the item id carries them, so the inventory and the saves keep plain strings.
 *
 *   <item>|<rarity>|<affix><value>,<affix><value>      e.g.  armor5^+2|rare|bull2,ox2      sword7~fire~2|fine|keen6
 *
 * The loot part is the OUTERMOST suffix: inside it sit the forge upgrade (`^+n`) and the enchantment (`~element~power`).
 * The value is stored as rolled, so a later balance change does not alter items already owned.
 * An id without `|` is a plain (common) item, as every item was before.
 */
import { findAffix } from '../data/affixes';
import type { Affix, GearRule } from '../data/affixes';
import type { StatusKind } from './status';
import type { Attributes, FighterStats } from './types';

export const RARITY_IDS = ['common', 'fine', 'rare', 'epic', 'legendary'] as const;
export type RarityId = (typeof RARITY_IDS)[number];

/** what a shop pays for gear of each rarity, times the plain item's price (#342) */
export const RARITY_PRICE: Readonly<Record<RarityId, number>> = { common: 1, fine: 1.5, rare: 2.5, epic: 4, legendary: 6 };

export interface RolledAffix {
  readonly affix: Affix;
  readonly value: number;
}

export interface LootParts {
  /** the id without its loot part: what the forge, the enchanter and the item tables read */
  readonly id?: string;
  readonly rarity: RarityId;
  readonly affixes: readonly RolledAffix[];
}

const SEP = '|';

export function readLootId(id?: string): LootParts {
  if (!id || !id.includes(SEP)) return { id, rarity: 'common', affixes: [] };
  const [inner, rarity, list = '', extra] = id.split(SEP);
  if (!inner || extra !== undefined || !RARITY_IDS.includes(rarity as RarityId)) return { id, rarity: 'common', affixes: [] };
  const affixes: RolledAffix[] = [];
  for (const part of list ? list.split(',') : []) {
    const m = part.match(/^([a-z][a-z-]*)(\d{1,3})$/);
    const affix = m && findAffix(m[1]);
    // an unknown affix (an older or newer build of the game) is dropped, the item itself stays usable
    if (affix && !affixes.some((a) => a.affix.id === affix.id)) affixes.push({ affix, value: Number(m[2]) });
  }
  return { id: inner, rarity: rarity as RarityId, affixes };
}

/** the id without its rarity and affixes */
export function stripLoot(id?: string): string | undefined {
  return readLootId(id).id;
}

export function writeLootId(id: string, rarity: RarityId, affixes: readonly RolledAffix[]): string {
  if (rarity === 'common' && !affixes.length) return stripLoot(id)!;
  return [stripLoot(id), rarity, affixes.map(({ affix, value }) => `${affix.id}${Math.max(0, Math.round(value))}`).join(',')].join(SEP);
}

/** what the affixes of the worn gear add up to, ready to add to a fighter (#339) */
export interface LootBonus {
  readonly attributes: Partial<Attributes>;
  readonly stats: Partial<FighterStats>;
  /** health back at the start of each own turn (#356) */
  readonly regeneration?: number;
  /** statuses a landed blow may cause, chance in % (#356) */
  readonly onHit?: readonly { readonly status: StatusKind; readonly chance: number }[];
  /** the rules of Epic and Legendary pieces (#356) */
  readonly rules?: readonly GearRule[];
}

export function lootBonus(ids: Iterable<string | undefined>): LootBonus | undefined {
  const attributes: Partial<Attributes> = {};
  const stats: Partial<FighterStats> = {};
  let regeneration = 0;
  const onHit: { status: StatusKind; chance: number }[] = [];
  const rules: GearRule[] = [];
  let any = false;
  for (const id of ids) {
    for (const { affix, value } of readLootId(id).affixes) {
      const m = affix.modifier;
      if (m.kind === 'attribute') attributes[m.key] = (attributes[m.key] ?? 0) + value;
      else if (m.kind === 'stat') stats[m.key] = (stats[m.key] ?? 0) + value;
      else if (m.kind === 'attack') stats.attackPower = (stats.attackPower ?? 0) + value;
      else if (m.kind === 'armour') stats.armour = (stats.armour ?? 0) + value;
      else if (m.kind === 'regeneration') regeneration += value;
      else if (m.kind === 'on-hit') onHit.push({ status: m.status, chance: value });
      else if (m.kind === 'rule') { if (!rules.includes(m.key)) rules.push(m.key); } else continue;
      any = true;
    }
  }
  if (!any) return undefined;
  return { attributes, stats, ...(regeneration && { regeneration }), ...(onHit.length && { onHit }), ...(rules.length && { rules }) };
}
