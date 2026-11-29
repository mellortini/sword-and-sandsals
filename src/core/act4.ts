/**
 * Act 4 in Aurelon (#315, docs/SCENARIUSZ.md act 4), besides the Great Tournament's ladder (data/tournament.ts):
 * - the Kindler's burnt chapel: his trial (Burning Edge) once the hero is in Aurelon. If Sefa died at the oasis and
 *   nobody warned him (`kindler.warned`, a rider sent from the oasis), he is dead before the hero arrives;
 * - the Tournament of Schools: the ludus's best ward against Ludus Lach, three knock-out rounds, one a day, fought
 *   by the combat core (`autoWardBout`); flags `schools.round`, `schools.day`, `schools.result` ('won' | 'out');
 * - the Crypts Under the Arena: their prize `corvin.ledgers` is the proof of Corvin's crimes; looked at once
 *   (`corvin.evidence`), it gives the ending where he stands trial.
 */
import type { SavedCharacter } from './save';
import { flagOf, setFlag, storyOf } from './story';
import { trialStatus } from './trials';
import type { TrialStatus } from './trials';
import { masterDeadFlag } from './trials';
import { whereabouts } from './travel';
import { autoWardBout } from './wardFights';
import type { WardBout } from './wardFights';
import { wardsOf } from './wards';
import { findMaster } from '../data/masters';

export const KINDLER_TRIAL_URL = '?view=prefight&trial=kindler';

/** the Kindler is dead: killed by the Grey Hand, because Sefa died and no one warned him */
export function kindlerLost(character: SavedCharacter): boolean {
  const story = storyOf(character);
  return flagOf(story, masterDeadFlag('sefa')) === true && flagOf(story, 'kindler.warned') !== true;
}

export type ChapelState = { readonly kind: 'away' } | { readonly kind: 'trial'; readonly status: TrialStatus };

/** what the chapel offers: nothing away from Aurelon; else the Kindler's trial (or his grave) */
export function chapel(character: SavedCharacter): ChapelState {
  if (whereabouts(character) !== 'aurelon') return { kind: 'away' };
  if (kindlerLost(character)) return { kind: 'trial', status: 'dead' };
  return { kind: 'trial', status: trialStatus(character, storyOf(character), findMaster('kindler')!.rules) };
}

/** the Kindler's death written into the story the first time the chapel is found cold */
export function settleKindler(character: SavedCharacter): SavedCharacter {
  const story = storyOf(character);
  if (!kindlerLost(character) || flagOf(story, masterDeadFlag('kindler')) === true) return character;
  return { ...character, story: setFlag(story, masterDeadFlag('kindler')) };
}

export const SCHOOL_ROUNDS = ['quarterfinal', 'semifinal', 'final'] as const;
export const LACH = 'Ludus Lach';

export type SchoolsState =
  | { readonly kind: 'away' }
  | { readonly kind: 'no-ward' }
  | { readonly kind: 'rested'; readonly round: number }
  | { readonly kind: 'ready'; readonly round: number; readonly ward: string }
  | { readonly kind: 'done'; readonly result: 'won' | 'out' };

/** the ludus's champion for the tournament: its highest-level ward */
const champion = (character: SavedCharacter) => [...wardsOf(character)].sort((a, b) => b.level - a.level)[0];

export function schools(character: SavedCharacter): SchoolsState {
  if (whereabouts(character) !== 'aurelon') return { kind: 'away' };
  const story = storyOf(character);
  const result = flagOf(story, 'schools.result');
  if (result === 'won' || result === 'out') return { kind: 'done', result };
  const round = Number(flagOf(story, 'schools.round') ?? 0);
  const ward = champion(character);
  if (!ward) return { kind: 'no-ward' };
  if (flagOf(story, 'schools.day') === story.day) return { kind: 'rested', round };
  return { kind: 'ready', round, ward: ward.name };
}

/** one round of the Tournament of Schools: the best ward fights Ludus Lach's man; a loss is the end of it */
export function schoolsRound(character: SavedCharacter, seed: number): { character: SavedCharacter; bout: WardBout; round: string } {
  const state = schools(character);
  if (state.kind !== 'ready') throw new RangeError(`No round of the Tournament of Schools now: ${state.kind}.`);
  const bout = autoWardBout(seed >>> 0, champion(character)!);
  let story = setFlag(setFlag(storyOf(character), 'schools.day', storyOf(character).day), 'schools.round', state.round + 1);
  if (!bout.won) story = setFlag(story, 'schools.result', 'out');
  else if (state.round + 1 === SCHOOL_ROUNDS.length) story = setFlag(story, 'schools.result', 'won');
  return { character: { ...character, story }, bout: { ...bout, opponent: `${LACH}’s ${bout.opponent}` }, round: SCHOOL_ROUNDS[state.round] };
}

/** Corvin's ledgers carried out of the Crypts and not read yet */
export const ledgersDue = (character: SavedCharacter) => {
  const story = storyOf(character);
  return flagOf(story, 'corvin.ledgers') === true && flagOf(story, 'corvin.evidence') !== true;
};

/** the ledgers read: proof enough to put Corvin before a court */
export function readLedgers(character: SavedCharacter): SavedCharacter {
  return ledgersDue(character) ? { ...character, story: setFlag(storyOf(character), 'corvin.evidence') } : character;
}
