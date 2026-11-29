/**
 * The finale (#316, docs/SCENARIUSZ.md act 4): home to Kamionka, down the Tomb of the First Step (no Masters'
 * techniques there, only the hero's own Rhythm), and up with his last scroll (`firststep.scroll`, the tomb's prize).
 * Read once (`firststep.read`), it opens the Great Tournament's final with Corvin. In the final the scroll's hero starts
 * halfway up the Rhythm (`SCROLL_RHYTHM`) and stands, for the first time, on the full Seventh Step: a blow on it can be
 * neither missed nor blocked.
 */
import type { SavedCharacter } from './save';
import { flagOf, setFlag, storyOf } from './story';
import type { FighterSetup } from './types';
import { AURELON_TOURNAMENT } from '../data/tournament';

export const SCROLL_FLAG = 'firststep.scroll';
export const FINAL_BOUT = AURELON_TOURNAMENT.at(-1)!.id;
/** the Rhythm the scroll's hero starts the final with */
export const SCROLL_RHYTHM = 50;

export const hasScroll = (character: SavedCharacter) => flagOf(storyOf(character), SCROLL_FLAG) === true;

/** why a league bout cannot be fought yet, beyond its place (#68): the final waits for the scroll */
export const finalLocked = (character: SavedCharacter, boutId: string) => boutId === FINAL_BOUT && !hasScroll(character);

/** the scroll carried out of the tomb and not read yet */
export const scrollDue = (character: SavedCharacter) => hasScroll(character) && flagOf(storyOf(character), 'firststep.read') !== true;

export function readScroll(character: SavedCharacter): SavedCharacter {
  return scrollDue(character) ? { ...character, story: setFlag(storyOf(character), 'firststep.read') } : character;
}

/** what the hero brings into a bout: in the final, with the scroll, half the Rhythm and the full Seventh Step */
export function finalEdge(character: SavedCharacter | undefined, boutId: string | undefined): Pick<FighterSetup, 'rhythmStart' | 'fullStep'> {
  return character && boutId === FINAL_BOUT && hasScroll(character) ? { rhythmStart: SCROLL_RHYTHM, fullStep: true } : {};
}
