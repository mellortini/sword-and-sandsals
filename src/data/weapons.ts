import { ITEMS } from './equipment';

export const WEAPON_FAMILIES = ['sword', 'axe', 'spear', 'hammer', 'trident'] as const;
export type WeaponFamily = (typeof WEAPON_FAMILIES)[number];
export type DamageType = 'cut' | 'pierce' | 'crush';

export interface Weapon {
  readonly id: string;
  readonly family: WeaponFamily;
  readonly tier: number;
  readonly name: string;
  readonly damageType: DamageType;
  readonly damage: number;
  /** Attack speed multiplier, where 1 is the base speed. */
  readonly speed: number;
  /** Reach in logical combat units. */
  readonly range: number;
  readonly minLevel: number;
  readonly minMight: number;
  readonly price: number;
}

const TIERS = [
  { name: 'Scrapwood', damage: 4, minMight: 0 },
  { name: 'Rough Iron', damage: 6, minMight: 1 },
  { name: 'Hammered Bronze', damage: 8, minMight: 2 },
  { name: 'Riveted Bronze', damage: 11, minMight: 3 },
  { name: 'Tempered Bronze', damage: 14, minMight: 5 },
  { name: 'Forged Iron', damage: 18, minMight: 7 },
  { name: 'Pattern Steel', damage: 22, minMight: 9 },
  { name: 'Legion Plate', damage: 27, minMight: 11 },
  { name: 'Champion', damage: 33, minMight: 14 },
  { name: 'Gilded Legend', damage: 40, minMight: 18 },
];

interface FamilyBalance {
  name: string;
  damageType: DamageType;
  damageBonus: number;
  speed: number;
  range: number;
  /** the family's share of the tier's damage (#406): the heavier the weapon, the harder it hits */
  damageScale: number;
  mightBonus: number;
  /** a heavy family's own Might requirement per tier (#406), in place of the tier's plus `mightBonus` */
  heavyMight?: readonly number[];
  armourPriceShare: number;
}

/**
 * Might asked by the heavy families (#406). Tiers 1-2 stay low (the prologue hands out a hammer); from tier 3 an axe
 * needs about the Might of a gladiator who spreads its points evenly at the tier's level, a hammer 2-3 more.
 */
const AXE_MIGHT = [2, 3, 10, 11, 14, 16, 20, 23, 27, 31];
const HAMMER_MIGHT = [4, 5, 12, 13, 16, 18, 22, 25, 29, 33];

const FAMILIES: Record<WeaponFamily, FamilyBalance> = {
  sword: { name: 'Sword', damageType: 'cut', damageBonus: 1, speed: 1, range: 2, damageScale: 1, mightBonus: 0, armourPriceShare: 0.45 },
  axe: { name: 'Axe', damageType: 'cut', damageBonus: 0, speed: 0.88, range: 2, damageScale: 1.1, heavyMight: AXE_MIGHT, mightBonus: 2, armourPriceShare: 0.5 },
  spear: { name: 'Spear', damageType: 'pierce', damageBonus: 1, speed: 1.05, range: 3, damageScale: 1.08, mightBonus: 1, armourPriceShare: 0.55 },
  hammer: { name: 'Hammer', damageType: 'crush', damageBonus: 0, speed: 0.72, range: 1.5, damageScale: 1.34, heavyMight: HAMMER_MIGHT, mightBonus: 4, armourPriceShare: 0.6 },
  // #258: one hand, a spear's reach (as long as one); the other hand throws the net once a bout
  trident: { name: 'Trident', damageType: 'pierce', damageBonus: 1, speed: 1, range: 3, damageScale: 1, mightBonus: 1, armourPriceShare: 0.55 },
};

const weaponCatalogue: Weapon[] = TIERS.flatMap((balance, index) => {
  const tier = index + 1;
  const armour = ITEMS.filter((piece) => piece.tier === tier);
  if (!armour.length) throw new Error(`Missing armour prices for weapon tier ${tier}`);

  const setPrice = armour.reduce((total, piece) => total + piece.price, 0);
  const minLevel = Math.max(...armour.map((piece) => piece.minLevel));
  return WEAPON_FAMILIES.map((family) => {
    const profile = FAMILIES[family];
    return {
      id: `${family}${tier}`,
      family,
      tier,
      name: `${balance.name} ${profile.name}`,
      damageType: profile.damageType,
      damage: Math.round(balance.damage * profile.damageScale) + profile.damageBonus,
      speed: profile.speed,
      range: profile.range,
      minLevel,
      minMight: profile.heavyMight?.[index] ?? balance.minMight + profile.mightBonus,
      // Price uses the actual sum of the five sold pieces and rounds to the same 5-gold increment.
      price: Math.round(setPrice * profile.armourPriceShare / 5) * 5,
    };
  });
});

export const WEAPONS: readonly Weapon[] = weaponCatalogue;

export function replaceWeaponCatalogue(weapons: readonly Weapon[]): void {
  weaponCatalogue.splice(0, weaponCatalogue.length, ...weapons);
}

export function weapon(family: WeaponFamily, tier: number): Weapon | undefined {
  return WEAPONS.find((entry) => entry.family === family && entry.tier === tier);
}
