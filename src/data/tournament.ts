/**
 * The Great Tournament in Aurelon (#315, docs/SCENARIUSZ.md act 4): a quarterfinal, a semifinal and the final, as a
 * league on the ladder after Red Sands. The final is Ser Corvin Lach: the Grey Hand, who knows the Masters' techniques
 * and fights in two phases like a dungeon boss (#61). Fought in Aurelon only (Bartek's cart, #68).
 */
import type { AiProfile } from '../core/ai';
import { TECHNIQUES } from '../core/techniques';
import type { Attributes } from '../core/types';
import { ladderAttributes } from './leagues';
import type { PulpportBout } from './leagues';
import { weapon } from './weapons';
import type { WeaponFamily } from './weapons';

interface Contender {
  readonly id: string;
  readonly name: string;
  readonly level: number;
  readonly profile: AiProfile;
  readonly face: number;
  readonly family: WeaponFamily;
  readonly strengths: Partial<Attributes>;
}

function contender({ id, name, level, profile, face, family, strengths }: Contender): PulpportBout {
  const blade = `${family}10`;
  return {
    id, name, level, profile,
    appearance: { skin: (face + 1) % 10, face, hair: (face + 6) % 10, hairColor: face % 4, beard: face % 3 },
    setup: {
      name, level,
      attributes: ladderAttributes(id, level, { might: 26, agility: 18, precision: 22, guard: 20, vitality: 24, stamina: 22, ...strengths }, { weapon: blade }),
      equipment: { helmet: 10, armor: 10, shoulders: 10, greaves: 10, boots: 10, weapon: blade },
    },
  };
}

const gilded = weapon('sword', 10)!;
const corvin = contender({ id: 'tournament-final', name: 'Ser Corvin Lach', level: 58, profile: 'aggressor', face: 4, family: 'sword',
  strengths: { might: 30, agility: 24, precision: 28, guard: 24, vitality: 28, stamina: 26, charm: 20 } });

/** quarterfinal, semifinal, final: in this order on the ladder */
export const AURELON_TOURNAMENT: readonly PulpportBout[] = [
  contender({ id: 'tournament-quarter', name: 'Marius of the Royal Guard', level: 52, profile: 'defender', face: 2, family: 'spear',
    strengths: { guard: 26 } }),
  contender({ id: 'tournament-semi', name: 'Lucilla Ironveil', level: 55, profile: 'aggressor', face: 7, family: 'axe',
    strengths: { might: 32, stamina: 26 } }),
  {
    ...corvin,
    // the Grey Hand: every Master's technique, and a second phase below half his health
    setup: { ...corvin.setup, techniques: [...TECHNIQUES], boss: {} },
    champion: {
      line: 'Eleven champions, four masters. You were supposed to be the twelfth.',
      weapon: { ...gilded, id: 'corvins-gilded-blade', name: 'Corvin’s Gilded Blade', damage: gilded.damage + 6 },
    },
  },
];

/** is this a bout of the Great Tournament (fought in Aurelon) */
export const isTournamentBout = (id: string | undefined) => AURELON_TOURNAMENT.some((b) => b.id === id);
