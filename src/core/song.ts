/**
 * Fabian's song (#312): the verses of an act chosen from what the hero did (`data/song.ts`) and shown as a story scene
 * between the acts. Pure: `songContext` reads the save, `composeSong` picks the verses, `songScene` lays them on
 * pictures for the story player. Played once, after act 1's last champion (`song.act1`).
 */
import type { SavedCharacter } from './save';
import { flagOf, storyOf } from './story';
import { techniqueFlag } from './techniques';
import { championBout } from './thumb';
import { ACT1_SONG } from '../data/song';
import type { StoryScene } from '../data/story';

export interface SongContext {
  readonly name: string;
  /** the weapon family in the hero's hand (sword when none) */
  readonly weapon: string;
  /** the start chosen in the prologue (D1, #297): 'sword' | 'hammer' | 'dream'; undefined before it exists */
  readonly start?: string;
  /** champions spared and finished (#304), by name */
  readonly spared: readonly string[];
  readonly finished: readonly string[];
  readonly corvin?: string;
  readonly mirra?: string;
  readonly feintStep: boolean;
  readonly fame: number;
}

const CHAMPIONS = ['bronze-champion', 'silver-champion', 'gold-champion', 'champion-of-pulpport', 'legend-champion'];

export function songContext(character: SavedCharacter): SongContext {
  const story = storyOf(character);
  const text = (flag: string) => {
    const v = flagOf(story, flag);
    return typeof v === 'string' ? v : undefined;
  };
  const named = (prefix: string) => CHAMPIONS.filter((id) => flagOf(story, `${prefix}.${id}`) === true).map((id) => championBout(id)!.bout.name);
  const weapon = (character.hands?.weapon ?? character.look.weapon ?? 'sword').replace(/\d+$/, '');
  return {
    name: character.name, weapon: weapon === 'gladius' ? 'sword' : weapon, start: text('prologue.start'),
    spared: named('spared'), finished: named('finished'), corvin: text('corvin.contract'), mirra: text('mirra.fire'),
    feintStep: flagOf(story, techniqueFlag('feint_step')) === true, fame: story.reputation.fame,
  };
}

/** the verses of act 1's song for this hero, two lines each */
export function composeSong(character: SavedCharacter): string[] {
  const c = songContext(character);
  const champion = c.spared[0] ?? c.finished[0] ?? 'the champion';
  return ACT1_SONG.flatMap((pool) => {
    const verse = pool.find((v) => v.when(c)) ?? pool[pool.length - 1];
    return verse.lines.map((l) => l.replaceAll('{name}', c.name).replaceAll('{weapon}', c.weapon).replaceAll('{champion}', champion));
  });
}

/** pictures the song is sung over, in turn */
const PICTURES = ['story/act1_1a.jpg', 'story/act1_3a.jpg', 'story/act1_5a.jpg', 'story/act1_4a.jpg', 'story/act1_5b.jpg'];

/** the song as a story scene: a verse to a picture, the camera drifting slowly */
export function songScene(character: SavedCharacter): StoryScene {
  const lines = composeSong(character);
  const shots = [];
  for (let i = 0; i < lines.length; i += 2) {
    const k = i / 2;
    shots.push({ image: PICTURES[k % PICTURES.length], drift: [k % 2 ? 0.02 : -0.02, 0.01] as const, lines: lines.slice(i, i + 2) });
  }
  return { id: 'song-act1', after: 'legend-champion', title: 'Fabian’s Song', shots };
}

export const SONG_FLAG = 'song.act1';
