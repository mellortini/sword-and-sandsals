/**
 * Wards' traits (#301, docs/SCENARIUSZ.md 5.4): what makes one fighter of the ludus different from another. Each trait
 * is numbers `core/wards.ts` reads; none needs code of its own. A recruit draws one or two (`RANDOM_TRAITS`); `grudge`
 * comes only with a name (a spared opponent remembers who beat him).
 */
import type { StatusResistances } from '../core/status';
import type { Attributes } from '../core/types';

export const TRAITS = [
  'glutton', 'crowd-hungry', 'coward', 'sharp-eyed', 'grudge', 'northerner',
  'thick-skinned', 'quick-learner', 'greedy', 'loyal', 'brawler', 'showman',
] as const;
export type TraitId = (typeof TRAITS)[number];

export interface TraitRule {
  readonly name: string;
  readonly text: string;
  /** added to the ward's attributes */
  readonly attributes?: Partial<Attributes>;
  readonly resistances?: StatusResistances;
  /** times the board a week (`BOARD_PER_WARD`) */
  readonly board?: number;
  /** morale gained on a won bout, on top of the usual */
  readonly winMorale?: number;
  /** yields (the bout counts as lost, no wound) below this share of health */
  readonly yieldsBelow?: number;
  /** scouting missions (#305): steps better */
  readonly scout?: number;
  /** percentage of the usual chance to be wounded */
  readonly woundChance?: number;
  /** percentage of the usual experience */
  readonly experience?: number;
  /** loyalty each week, on top of the usual drift */
  readonly loyaltyWeek?: number;
  /** gold a week to the show arena (Ledger Day `otherIncome`) */
  readonly showGold?: number;
  /** loyalty a new recruit starts with, on top of the usual */
  readonly loyaltyStart?: number;
}

export const TRAIT_RULES: Readonly<Record<TraitId, TraitRule>> = {
  glutton: { name: 'Glutton', text: 'Eats for two. Fights like it, too.', attributes: { vitality: 3 }, board: 2 },
  'crowd-hungry': { name: 'Crowd-hungry', text: 'Lives for the roar: a win lifts him twice as high.', attributes: { charm: 1 }, winMorale: 10 },
  coward: { name: 'Coward', text: 'Yields when it hurts. Lives longer for it.', attributes: { agility: 1 }, yieldsBelow: 0.25, woundChance: 50 },
  'sharp-eyed': { name: 'Sharp-eyed', text: 'Sees what others miss. A better scout.', attributes: { precision: 1 }, scout: 1 },
  grudge: { name: 'Grudge', text: 'Remembers who beat him. Fights hardest against them.', attributes: { might: 1 }, loyaltyWeek: -1 },
  northerner: { name: 'Northerner', text: 'Rain? What rain. Shrugs off a soaking.', resistances: { soaked: 60 } },
  'thick-skinned': { name: 'Thick-skinned', text: 'Cuts close quickly; wounds seldom take.', attributes: { guard: 1 }, woundChance: 60 },
  'quick-learner': { name: 'Quick learner', text: 'Learns half again as fast in the yard.', experience: 150 },
  greedy: { name: 'Greedy', text: 'Asks for more and stays for less.', loyaltyWeek: -3 },
  loyal: { name: 'Loyal', text: 'Once he is yours, he stays yours.', loyaltyStart: 20, loyaltyWeek: 2 },
  brawler: { name: 'Brawler', text: 'All shoulders, no finesse.', attributes: { might: 2, precision: -1 } },
  showman: { name: 'Showman', text: 'Bows to the stands, and the stands pay.', attributes: { charm: 3 }, showGold: 5 },
};

/** the traits a recruit may draw at random */
export const RANDOM_TRAITS: readonly TraitId[] = TRAITS.filter((t) => t !== 'grudge');
