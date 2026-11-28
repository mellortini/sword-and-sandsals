/**
 * The story's recruits (#301, docs/SCENARIUSZ.md 3 and 5.4): fighters who join the ludus by what happens, not from the
 * market. A dialogue's `recruit` effect sets `ward.<id>` (#292); `core/wards.ts` then adds the fighter below.
 * And the rare one: Piotr "Gruby", the cook, who may turn up at the market once.
 */
import type { Attributes } from '../core/types';
import type { TraitId } from './traits';
import type { WeaponFamily } from './weapons';

export interface StoryRecruit {
  readonly id: string;
  readonly name: string;
  readonly level: number;
  /** the shape of the attributes; grown to the level like any recruit's */
  readonly attributes: Attributes;
  readonly family: WeaponFamily;
  readonly traits: readonly TraitId[];
  readonly loyalty: number;
  /** body build 0-2 and face, so the story's people look the same in every game */
  readonly build: number;
  readonly face: number;
}

const shape = (a: Partial<Attributes>): Attributes => ({ might: 5, agility: 5, precision: 5, guard: 5, vitality: 5, stamina: 5, charm: 3, arcana: 1, ...a });

export const STORY_RECRUITS: readonly StoryRecruit[] = [
  { id: 'stub', name: 'Stub', level: 2, attributes: shape({ agility: 8, precision: 6, might: 3 }), family: 'sword', traits: ['sharp-eyed', 'loyal'], loyalty: 70, build: 0, face: 4 },
  { id: 'bale', name: 'Bale', level: 12, attributes: shape({ might: 10, vitality: 10, agility: 3 }), family: 'hammer', traits: ['northerner', 'thick-skinned'], loyalty: 50, build: 2, face: 6 },
  { id: 'sorrel', name: 'Sorrel', level: 14, attributes: shape({ agility: 10, precision: 9, guard: 4 }), family: 'spear', traits: ['showman', 'quick-learner'], loyalty: 35, build: 0, face: 2 },
  { id: 'quintus', name: 'Quintus the First Blade', level: 30, attributes: shape({ precision: 9, agility: 8, guard: 8 }), family: 'sword', traits: ['crowd-hungry'], loyalty: 40, build: 1, face: 3 },
  { id: 'gruby', name: 'Piotr “Gruby”', level: 8, attributes: shape({ vitality: 14, might: 8, agility: 2 }), family: 'hammer', traits: ['glutton', 'loyal'], loyalty: 60, build: 2, face: 8 },
];

export const findStoryRecruit = (id: string) => STORY_RECRUITS.find((r) => r.id === id);

/** chance in percent that Gruby stands at the market, until he joins */
export const GRUBY_MARKET_CHANCE = 3;
