/**
 * The ending's screens (#317): after the final's last choice, the epilogue of the ending it leads to (with Corvin's
 * trial as a coda when the proof was found), written into the story; then New Game+ or keep playing. A lost final
 * plays its "Next year" epilogue and offers New Game+ too, but the hero may also fight the final again.
 */
import { corvinTried, endingFor, legacyOf, storeLegacy, withEnding } from '../core/endings';
import type { EndingId, LastChoice, Legacy } from '../core/endings';
import type { SavedCharacter } from '../core/save';
import { flagOf, setFlag, storyOf } from '../core/story';
import { COURT_SHOT, ENDINGS } from '../data/story';
import { openChoiceNote } from './dungeonMap';
import { playStory } from './storyPlayer';

type Save = (character: SavedCharacter) => Promise<void>;

const epilogue = (ending: EndingId, tried: boolean) =>
  tried && ending !== 'lost' ? { ...ENDINGS[ending], shots: [...ENDINGS[ending].shots, COURT_SHOT] } : ENDINGS[ending];

async function offerNewGamePlus(legacy: Legacy, kept: string) {
  const pick = await openChoiceNote('The End?', `${legacy.name}’s story is told. A new gladiator from Kamionka can begin, with ${legacy.name} teaching in the ludus.`,
    [{ pick: 'ng', label: 'New Game+: a new gladiator from Kamionka' }, { pick: 'stay', label: kept }], 'stay');
  if (pick !== 'ng') return;
  storeLegacy(legacy);
  location.search = '?view=creator';
}

/** the final won: the last choice's ending, its epilogue, and New Game+ */
export async function playEnding(character: SavedCharacter, save: Save): Promise<SavedCharacter> {
  const choice = (flagOf(storyOf(character), 'ending.choice') ?? 'accept') as LastChoice;
  const ending = endingFor(character, choice);
  await playStory(epilogue(ending, corvinTried(character)));
  const ended = withEnding(character, ending);
  await save(ended).catch(() => undefined);
  await offerNewGamePlus(legacyOf(ended)!, 'Keep playing');
  return ended;
}

/** the final lost: "Next year", once; New Game+ or another try at the final */
export async function playLostFinal(character: SavedCharacter, save: Save): Promise<SavedCharacter> {
  if (flagOf(storyOf(character), 'ending.lost') === true) return character;
  await playStory(ENDINGS.lost);
  const marked = { ...character, story: setFlag(storyOf(character), 'ending.lost') };
  await save(marked).catch(() => undefined);
  await offerNewGamePlus({ name: character.name, level: character.level, ending: 'lost' }, 'Fight the final again');
  return marked;
}
