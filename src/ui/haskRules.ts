/**
 * Old Hask's corner of the tavern (#299): what the corner offers, from the save. Pure, for the tavern screen.
 * - after the Bronze league he sits in the tavern (`talk`): the offer (`data/dialogues/oldHask.ts`);
 * - the offer taken (`hask.trial`), the trial is fought from the tavern once the Book of Duels opens it (#296),
 *   until then the book's value against the threshold (`closed`);
 * - the trial won: he tells the truth about the Order once (`truth`, `oldHaskTruth.ts`), then only drinks (`done`).
 */
import { bookEntries, playerBookValue, BOOK_THRESHOLDS } from '../core/duelBook';
import type { SavedCharacter } from '../core/save';
import { flagOf, storyOf } from '../core/story';
import { trialStatus } from '../core/trials';
import { findMaster } from '../data/masters';

/** the champion's bout whose fall brings Hask to the tavern */
export const HASK_AFTER = 'bronze-champion';
export const HASK_TRIAL_URL = '?view=prefight&trial=old-hask';

export type HaskCorner =
  | { readonly kind: 'absent' }
  | { readonly kind: 'talk' }
  | { readonly kind: 'closed'; readonly value: number; readonly need: number }
  | { readonly kind: 'ready'; readonly shown: boolean }
  | { readonly kind: 'truth' }
  | { readonly kind: 'done' };

export function haskCorner(character: SavedCharacter): HaskCorner {
  if (!character.leagueWins?.includes(HASK_AFTER)) return { kind: 'absent' };
  const story = storyOf(character);
  const trial = findMaster('old-hask')!.rules;
  const status = trialStatus(character, story, trial);
  if (status === 'won') return flagOf(story, 'hask.truth') === true ? { kind: 'done' } : { kind: 'truth' };
  const offer = flagOf(story, 'hask.trial');
  if (offer === undefined || status === 'dead') return { kind: 'talk' };
  if (status === 'closed') {
    const need = BOOK_THRESHOLDS.find((t) => t.id === trial.gate)!.value;
    return { kind: 'closed', value: playerBookValue(bookEntries(character)), need };
  }
  return { kind: 'ready', shown: offer === 'shown' };
}
