/**
 * How strong gear with affixes, rules and sets is (docs/BUILDY.md 7, measured for docs/BALANS.md "Sprzęt z afiksami").
 * Every number is a win rate of a gladiator in that gear against the same gladiator in plain gear of the same tier,
 * from mirrored pairs (both seats), half with two aggressors, half with two defenders.
 *
 *   npm test -- src/core/gearBalance.test.ts --silent=false
 */
import { GEAR_RULES, affixFits, affixValue, AFFIXES } from '../src/data/affixes';
import type { GearKind, GearRule } from '../src/data/affixes';
import { ITEMS } from '../src/data/equipment';
import { equipmentLoadout } from '../src/core/inventory';
import { rollAffixes } from '../src/core/items';
import { writeLootId } from '../src/core/lootId';
import type { RarityId } from '../src/core/lootId';
import { nextRandom } from '../src/core/rng';
import type { EquipmentLoadout, FighterSetup } from '../src/core/types';
import { compareContenders } from './balance';

const SLOTS = ['helmet', 'armor', 'shoulders', 'greaves', 'boots'] as const;
type Slot = (typeof SLOTS)[number];

/**
 * A gladiator of this level as the game builds one: 5 attribute points a level (progression.ts), spread evenly over
 * the six combat attributes. (tools/balance.ts uses a much slower growth, which makes any gear look stronger.)
 */
function attributesAt(level: number) {
  const each = 5 + Math.floor((5 * (level - 1)) / 6);
  return { might: each, agility: each, guard: each, precision: each, vitality: each, stamina: each };
}

const pieceId = (slot: Slot, tier: number) => ITEMS.find((i) => i.slot === slot && i.tier === tier)!.id;

/** plain ids of a full kit: five armour pieces of a tier (or the tiers given) and a sword */
function kitIds(tier: number, tiers: Partial<Record<Slot, number>> = {}): Record<Slot | 'weapon', string> {
  const ids = Object.fromEntries(SLOTS.map((s) => [s, pieceId(s, tiers[s] ?? tier)])) as Record<Slot, string>;
  return { ...ids, weapon: `sword${tier}` };
}

function winRate(a: FighterSetup, b: FighterSetup, pairs: number): number {
  const half = Math.ceil(pairs / 2);
  let wins = 0, fights = 0;
  for (const profile of ['aggressor', 'defender'] as const) {
    const r = compareContenders({ setup: a, profile }, { setup: b, profile }, half);
    wins += r.wins;
    fights += r.fights;
  }
  return Math.round((wins / fights) * 1000) / 10;
}

/** every piece of the kit with affixes of `rarity`, rolled from `seed` */
function lootKit(tier: number, rarity: RarityId, seed: number, only?: Slot | 'weapon'): EquipmentLoadout {
  let state = seed >>> 0;
  const sample = () => { const n = nextRandom(state); state = n.state; return n.value; };
  const ids = kitIds(tier);
  const out: Record<string, string> = {};
  for (const [slot, id] of Object.entries(ids)) {
    const kind: GearKind = slot === 'weapon' ? 'weapon' : (slot as Slot);
    if (only && slot !== only) { out[slot] = id; continue; }
    const affixes = rollAffixes(kind, rarity, sample).map((affix) => ({ affix, value: affixValue(affix, tier) }));
    out[slot] = writeLootId(id, rarity, affixes);
  }
  return equipmentLoadout(out);
}

const LEVELS = [{ level: 5, tier: 3 }, { level: 12, tier: 6 }, { level: 25, tier: 9 }];
const RARITIES: readonly RarityId[] = ['fine', 'rare', 'epic', 'legendary'];
/** the set tiers and a level that wears them */
const SET_LEVELS: Readonly<Record<number, number>> = { 1: 1, 2: 3, 3: 5, 4: 7, 5: 9, 6: 12, 7: 16, 8: 20, 9: 25, 10: 30 };

export function simulateGearBalance(pairs = 200, kits = 8) {
  // 1. rarity: one piece (the weapon) and the whole kit, against the plain kit of the same tier
  const rarity = LEVELS.map(({ level, tier }) => {
    const attributes = attributesAt(level);
    const plain = { level, attributes, equipment: equipmentLoadout(kitIds(tier)) };
    const row: Record<string, number | string> = { level, tier };
    for (const r of RARITIES) {
      let whole = 0, weapon = 0;
      for (let k = 0; k < kits; k++) {
        whole += winRate({ level, attributes, equipment: lootKit(tier, r, 1000 + k * 7) }, plain, Math.ceil(pairs / kits));
        weapon += winRate({ level, attributes, equipment: lootKit(tier, r, 2000 + k * 7, 'weapon') }, plain, Math.ceil(pairs / kits));
      }
      row[`${r} kit`] = Math.round((whole / kits) * 10) / 10;
      row[`${r} weapon`] = Math.round((weapon / kits) * 10) / 10;
    }
    return row;
  });

  // 2. each rule alone, on a plain piece that may carry it, at level 12 / tier 6
  const level = 12, tier = 6, attributes = attributesAt(level);
  const plainIds = kitIds(tier);
  const plain = { level, attributes, equipment: equipmentLoadout(plainIds) };
  const rules = GEAR_RULES.map((rule: GearRule) => {
    const affix = AFFIXES.find((a) => a.modifier.kind === 'rule' && a.modifier.key === rule)!;
    const slot = (['weapon', ...SLOTS] as const).find((s) => affixFits(affix, s))
      ?? 'weapon';
    // a shield rule goes on a shield in the off hand, against the same shield without it
    if (!affix.slots?.some((s) => s !== 'shield')) {
      const shielded = equipmentLoadout({ ...plainIds, offHand: `shield${tier}` });
      const ruled = equipmentLoadout({ ...plainIds, offHand: writeLootId(`shield${tier}`, 'epic', [{ affix, value: 1 }]) });
      return { rule, slot: 'shield', win: winRate({ level, attributes, equipment: ruled }, { level, attributes, equipment: shielded }, pairs) };
    }
    const ids = { ...plainIds, [slot]: writeLootId(plainIds[slot], 'epic', [{ affix, value: 1 }]) };
    return { rule, slot, win: winRate({ level, attributes, equipment: equipmentLoadout(ids) }, plain, pairs) };
  });

  // 3. each set: the full set against four pieces of it and boots one tier lower (the five-piece bonus alone,
  //    and a little armour), and three pieces against two (the three-piece bonus, with a little armour)
  const sets = Object.entries(SET_LEVELS).map(([t, lvl]) => {
    const setTier = Number(t);
    const attrs = attributesAt(lvl);
    const lower = Math.max(1, setTier - 1);
    const other = setTier === 1 ? 2 : lower;
    const full = equipmentLoadout(kitIds(setTier));
    const four = equipmentLoadout(kitIds(setTier, { boots: other }));
    const three = equipmentLoadout(kitIds(setTier, { greaves: other, boots: other }));
    const two = equipmentLoadout(kitIds(setTier, { shoulders: other, greaves: other, boots: other }));
    return {
      tier: setTier,
      five: winRate({ level: lvl, attributes: attrs, equipment: full }, { level: lvl, attributes: attrs, equipment: four }, pairs),
      three: winRate({ level: lvl, attributes: attrs, equipment: three }, { level: lvl, attributes: attrs, equipment: two }, pairs),
    };
  });

  return { rarity, rules, sets };
}
