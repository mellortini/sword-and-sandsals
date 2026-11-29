import type { AiProfile } from '../core/ai';
import type { StatusKind } from '../core/status';
import type { Attributes, FighterSetup } from '../core/types';
import { ladderAttributes, PULPPORT_LEGEND } from './leagues';
import type { PulpportBout } from './leagues';
import { weapon } from './weapons';
import type { WeaponFamily } from './weapons';

export type RegionId = 'pulpport' | 'kraftmoor' | 'redsands';

interface Region {
  readonly name: string;
  readonly unlockAfterBout?: string;
  readonly openingStatus?: StatusKind;
  readonly startingPositions?: { readonly player: number; readonly enemy: number };
  /** gusts push the fighters back at the start of their turns (#69, Red Sands) */
  readonly wind?: boolean;
}

export const REGIONS: Readonly<Record<RegionId, Region>> = {
  pulpport: { name: 'Brackwater' },
  kraftmoor: {
    name: 'Kragmoor',
    unlockAfterBout: PULPPORT_LEGEND.at(-1)!.id,
    openingStatus: 'soaked',
    startingPositions: { player: 6, enemy: 14 },
  },
  redsands: {
    name: 'Red Sands',
    unlockAfterBout: 'kraftmoor-foreman',
    wind: true,
  },
};

export interface RegionalOpponent {
  readonly id: string;
  readonly name: string;
  readonly level: number;
  readonly profile: AiProfile;
  readonly setup: FighterSetup;
  readonly appearance: PulpportBout['appearance'];
}

interface KraftmoorRival {
  readonly id: string;
  readonly name: string;
  readonly level: number;
  readonly profile: AiProfile;
  readonly face: number;
  readonly tier: 8 | 9 | 10;
  readonly family: WeaponFamily;
  readonly strengths: Partial<Attributes>;
}

function kraftmoorRival({ id, name, level, profile, face, tier, family, strengths }: KraftmoorRival): RegionalOpponent {
  return {
    id, name, level, profile,
    appearance: { skin: (face + 2) % 10, face, hair: (face + 3) % 10, hairColor: face % 4, beard: face % 3 },
    setup: {
      name, level,
      attributes: ladderAttributes(id, level, { might: 21, guard: 15, vitality: 14, stamina: 14, agility: 11, precision: 14, ...strengths },
        { weapon: `${family}${tier}` }),
      equipment: { helmet: tier, armor: tier, shoulders: tier, greaves: tier, boots: tier, weapon: `${family}${tier}` },
    },
  };
}

/** Kragmoor's ladder (#67), in the order the mine-town's yard meets them; its foreman is the champion. */
export const KRAFTMOOR_OPPONENTS: readonly RegionalOpponent[] = [
  kraftmoorRival({ id: 'kraftmoor-coldpress', name: 'Octavia Coldiron', level: 33, profile: 'defender', face: 0, tier: 8, family: 'hammer',
    strengths: { guard: 18 } }),
  kraftmoorRival({ id: 'kraftmoor-drain', name: 'Nero at the Drain', level: 34, profile: 'aggressor', face: 1, tier: 8, family: 'axe',
    strengths: { might: 24, stamina: 17 } }),
  kraftmoorRival({ id: 'kraftmoor-bulkhead', name: 'Fausta Bulkhead', level: 35, profile: 'defender', face: 2, tier: 9, family: 'spear',
    strengths: { precision: 18 } }),
  kraftmoorRival({ id: 'kraftmoor-frostline', name: 'Titus Frostline', level: 36, profile: 'aggressor', face: 4, tier: 9, family: 'sword',
    strengths: { agility: 15, precision: 16 } }),
  kraftmoorRival({ id: 'kraftmoor-layer', name: 'Nona Nine-Rivets', level: 38, profile: 'defender', face: 6, tier: 9, family: 'hammer',
    strengths: { guard: 20, vitality: 21 } }),
  kraftmoorRival({ id: 'kraftmoor-foreman', name: 'Severus of the Forge', level: 40, profile: 'aggressor', face: 7, tier: 10, family: 'hammer',
    strengths: { might: 28, guard: 20, vitality: 24, stamina: 21, precision: 18 } }),
];

const foremanMaul = weapon('hammer', 10);
const mirageBlade = weapon('sword', 10)!;
if (!foremanMaul) throw new Error('Kragmoor’s champion needs the tier-ten hammer.');

/**
 * Kragmoor as a league on the ladder (#67): the same fighters, the foreman at the summit as its champion with his maul
 * as the prize. It opens once Brackwater's Legend champion falls (`REGIONS.kraftmoor.unlockAfterBout`), and its bouts are
 * fought in the Kragmoor arena in steady rain.
 */
export const KRAGMOOR_LADDER: readonly PulpportBout[] = KRAFTMOOR_OPPONENTS.map((o, i, all) => (i < all.length - 1 ? o : {
  ...o,
  champion: {
    line: 'Rain’s the only thing in Kragmoor that never gets tired. Then there’s me.',
    weapon: { ...foremanMaul, id: 'foremans-maul', name: 'The Foreman’s Maul', damage: foremanMaul.damage + 5 },
  },
}));

/** is this a Kragmoor bout (fought in the rain, in the Kragmoor arena) */
export const isKragmoorBout = (id: string | undefined) => KRAGMOOR_LADDER.some((b) => b.id === id);

interface RedSandsRival {
  readonly id: string;
  readonly name: string;
  readonly level: number;
  readonly profile: AiProfile;
  readonly face: number;
  readonly tier: 9 | 10;
  /** two daggers (the acrobats), or a blade of a family */
  readonly family: WeaponFamily | 'daggers';
  readonly strengths: Partial<Attributes>;
}

/** a Red Sands fighter (#69): quick, light-armoured, built on Agility and Precision */
function redSandsRival({ id, name, level, profile, face, tier, family, strengths }: RedSandsRival): RegionalOpponent {
  const blade = family === 'daggers' ? 'daggers' : `${family}${tier}`;
  const light = tier - 2;
  return {
    id, name, level, profile,
    appearance: { skin: 2 + (face % 4), face, hair: (face + 5) % 10, hairColor: face % 4, beard: (face + 1) % 3 },
    setup: {
      name, level,
      attributes: ladderAttributes(id, level, { agility: 24, precision: 20, might: 14, guard: 11, vitality: 14, stamina: 16, ...strengths }, { weapon: blade }),
      // the acrobats fight light: helmet and boots of a lower tier, no heavy armour
      equipment: { helmet: light, boots: light, greaves: light, weapon: blade },
    },
  };
}

/** Red Sands' ladder (#69): the caravan town's acrobats and knife-fighters; the Mirage is its champion. */
export const RED_SANDS_OPPONENTS: readonly RegionalOpponent[] = [
  redSandsRival({ id: 'redsands-kesra', name: 'Kesra Sandstep', level: 42, profile: 'aggressor', face: 3, tier: 9, family: 'daggers',
    strengths: { agility: 26 } }),
  redSandsRival({ id: 'redsands-idris', name: 'Idris of the Caravans', level: 43, profile: 'defender', face: 5, tier: 9, family: 'spear',
    strengths: { guard: 16, precision: 22 } }),
  redSandsRival({ id: 'redsands-nadia', name: 'Nadia Dunerunner', level: 44, profile: 'aggressor', face: 8, tier: 9, family: 'daggers',
    strengths: { agility: 28, stamina: 19 } }),
  redSandsRival({ id: 'redsands-tarek', name: 'Tarek Two-Knives', level: 46, profile: 'aggressor', face: 2, tier: 10, family: 'daggers',
    strengths: { might: 18, precision: 24 } }),
  redSandsRival({ id: 'redsands-lina', name: 'Lina Quickveil', level: 47, profile: 'defender', face: 9, tier: 10, family: 'sword',
    strengths: { agility: 27, guard: 15 } }),
  redSandsRival({ id: 'redsands-mirage', name: 'Amun the Mirage', level: 50, profile: 'aggressor', face: 6, tier: 10, family: 'daggers',
    strengths: { agility: 32, precision: 26, vitality: 20, stamina: 22 } }),
];

/**
 * Red Sands as a league (#69): opens after Kragmoor's champion, fought in the Red Sands arena in the wind; the Mirage,
 * its champion, fights in a sandstorm too (`sandstorm`, as in Sefa's trial).
 */
export const RED_SANDS_LADDER: readonly PulpportBout[] = RED_SANDS_OPPONENTS.map((o, i, all) => (i < all.length - 1 ? o : {
  ...o,
  setup: { ...o.setup, trialRules: ['sandstorm'] },
  champion: {
    line: 'You came for the sand? The sand came for you.',
    weapon: { ...mirageBlade, id: 'mirage-blade', name: 'The Mirage Blade', damage: mirageBlade.damage + 4 },
  },
}));

/** is this a Red Sands bout (fought in the wind, in the Red Sands arena) */
export const isRedSandsBout = (id: string | undefined) => RED_SANDS_LADDER.some((b) => b.id === id);
