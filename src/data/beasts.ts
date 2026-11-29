import type { AiProfile } from '../core/ai';
import type { FighterSetup } from '../core/types';

interface BeastOpponent {
  readonly profile: AiProfile;
  readonly setup: FighterSetup;
}

/** the menagerie's beasts with puppets of their own (#60, blender/beasts.py) */
export type BeastKind = 'lion' | 'bear';
export const isBeastKind = (v: unknown): v is BeastKind => v === 'lion' || v === 'bear';

export const BEAST_OPPONENTS = {
  lion: {
    profile: 'lion',
    setup: {
      name: 'Menagerie Lion', level: 18,
      attributes: { might: 12, agility: 15, precision: 12, guard: 7, vitality: 11, stamina: 14 },
    },
  },
  bear: {
    profile: 'bear',
    setup: {
      name: 'Menagerie Bear', level: 22,
      attributes: { might: 18, agility: 5, precision: 10, guard: 14, vitality: 17, stamina: 12 },
    },
  },
} as const satisfies Readonly<Record<string, BeastOpponent>>;
