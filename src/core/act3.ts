/**
 * Act 3 on the Red Sands (#314, docs/SCENARIUSZ.md): when its two story moments are due.
 * - the oasis (D5) after Sefa's trial is won, once (`sefa.oasis` is set by the choice);
 * - the mask after the Grey Hand falls in the Tombs Under the Dune (the tombs' prize `greyhand.mask`), once
 *   (`greyhand.unmasked`: Corvin is the Grey Hand from then on).
 * Sefa's trial is fought from the oasis, in Red Sands only, once the caravan town's scene has introduced her.
 */
import type { SavedCharacter } from './save';
import { flagOf, setFlag, storyOf } from './story';
import { trialStatus, trialWonFlag } from './trials';
import type { TrialStatus } from './trials';
import { whereabouts } from './travel';
import { findMaster } from '../data/masters';

export const SEFA_TRIAL_URL = '?view=prefight&trial=sefa';
/** the Red Sands bout whose scene introduces Sefa */
export const SEFA_AFTER = 'redsands-kesra';

export type OasisState = { readonly kind: 'away' } | { readonly kind: 'unknown' } | { readonly kind: 'trial'; readonly status: TrialStatus };

/** what the oasis offers: nothing away from Red Sands or before Sefa is met; else her trial's state */
export function oasis(character: SavedCharacter): OasisState {
  if (whereabouts(character) !== 'red-sands') return { kind: 'away' };
  if (!character.leagueWins?.includes(SEFA_AFTER)) return { kind: 'unknown' };
  return { kind: 'trial', status: trialStatus(character, storyOf(character), findMaster('sefa')!.rules) };
}

/** Sefa's trial won and the oasis's choice not made yet */
export const oasisDue = (character: SavedCharacter) => {
  const story = storyOf(character);
  return flagOf(story, trialWonFlag('sefa')) === true && flagOf(story, 'sefa.oasis') === undefined;
};

/** the Grey Hand's mask brought out of the tombs and not yet looked under */
export const maskDue = (character: SavedCharacter) => {
  const story = storyOf(character);
  return flagOf(story, 'greyhand.mask') === true && flagOf(story, 'greyhand.unmasked') !== true;
};

/** the mask off: the Grey Hand is Corvin */
export function unmask(character: SavedCharacter): SavedCharacter {
  return maskDue(character) ? { ...character, story: setFlag(storyOf(character), 'greyhand.unmasked') } : character;
}
