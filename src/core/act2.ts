/**
 * Act 2 in Kragmoor (#313, docs/SCENARIUSZ.md): Brann's fall. The night after his trial is won in the Flooded Mines
 * the Grey Hand kills him, and the hero who fights him loses: a scripted defeat that leaves `GREY_HAND_LEAVES` of the
 * health. Brann is dead from then on (`masterDeadFlag`), the Grey Hand met (`greyhand.met`).
 */
import { GREY_HAND_LEAVES } from '../data/story';
import type { SavedCharacter } from './save';
import { flagOf, setFlag, storyOf } from './story';
import { templeHealingQuote } from './temple';
import { masterDeadFlag, trialWonFlag } from './trials';

/** Brann's trial is won and the night after it has not come yet */
export function brannFallDue(character: SavedCharacter): boolean {
  const story = storyOf(character);
  return flagOf(story, trialWonFlag('brann')) === true && flagOf(story, masterDeadFlag('brann')) !== true;
}

/** the night of Brann's fall: Brann dead, the Grey Hand met, the hero beaten down to under a third of the health */
export function brannFalls(character: SavedCharacter): SavedCharacter {
  if (!brannFallDue(character)) return character;
  const { health, maxHealth } = templeHealingQuote(character);
  const story = setFlag(setFlag(storyOf(character), masterDeadFlag('brann')), 'greyhand.met', 'lost');
  return { ...character, story, health: Math.min(health, Math.max(1, Math.round(maxHealth * GREY_HAND_LEAVES))) };
}
