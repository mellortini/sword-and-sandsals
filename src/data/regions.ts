import type { AiProfile } from '../core/ai';
import type { StatusKind } from '../core/status';
import type { Attributes, FighterSetup } from '../core/types';
import { ladderAttributes, PULPPORT_LEGEND } from './leagues';
import type { PulpportBout } from './leagues';
import { weapon } from './weapons';
import type { WeaponFamily } from './weapons';

export type RegionId = 'pulpport' | 'kraftmoor';

interface Region {
  readonly name: string;
  readonly unlockAfterBout?: string;
  readonly openingStatus?: StatusKind;
  readonly startingPositions?: { readonly player: number; readonly enemy: number };
}

export const REGIONS: Readonly<Record<RegionId, Region>> = {
  pulpport: { name: 'Brackwater' },
  kraftmoor: {
    name: 'Kragmoor',
    unlockAfterBout: PULPPORT_LEGEND.at(-1)!.id,
    openingStatus: 'soaked',
    startingPositions: { player: 6, enemy: 14 },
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
