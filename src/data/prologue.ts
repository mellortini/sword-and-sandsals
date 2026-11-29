/**
 * The prologue in Kamionka (#297, docs/SCENARIUSZ.md 4): the festival and the brawl before the first bout, then the goat,
 * Bartek's cart and the choice D1 after it. Pictures by blender/story_prolog.py (assets/story/prolog_<shot>.jpg).
 *
 * D1 sets `prologue.start`: 'sword' (grandfather's old sword), 'hammer' (father's cobbler's hammer) or 'dream' (more gold
 * and a little Fame). `applyStart` hands the weapon over; the song of act 1 (#312) remembers the choice.
 */
import type { Dialogue } from '../core/dialogue';
import type { SavedCharacter } from '../core/save';
import { flagOf, storyOf } from '../core/story';
import type { StoryScene } from './story';

export const FESTIVAL_FLAG = 'prologue.festival';
export const START_FLAG = 'prologue.start';
/** the village strongman of the first bout */
export const STRONGMAN = 'Wojtek the Strongman';

export const PROLOGUE_FESTIVAL: StoryScene = {
  id: 'prologue-festival', after: '', title: 'Kamionka',
  shots: [
    { image: 'story/prolog_p1.jpg', drift: [0.0, -0.02], lines: [
      'Kamionka keeps one festival a year, for the First Step, the Master who walked out of this village a hundred years ago.',
      'Fabian sings about him. Gruby roasts the pig. Old Mikołaj sells a true tooth of the First Step, third one this year.',
    ] },
    { image: 'story/prolog_p2.jpg', drift: [0.02, 0.0], lines: [
      'Then Wojtek the Strongman knocked over your cup, and the whole square made a ring.',
      'Adi chalked the odds on his slate. Ten to one against you. “Trust Adi,” he said.',
    ] },
  ],
};

export const PROLOGUE_ROAD: StoryScene = {
  id: 'prologue-road', after: '', title: 'The Road to Brackwater',
  shots: [
    { image: 'story/prolog_p3.jpg', drift: [-0.02, 0.0], lines: [
      'In the morning you sold the goat. Your mother cried. The goat did not.',
      'A purse of coins, enough for the road and one month of a gladiator school, if the school is cheap.',
    ] },
    { image: 'story/prolog_p4.jpg', drift: [0.02, 0.01], lines: [
      'Bartek the Carter took you to the port. “Brackwater’s three days out. Second trip’s cheaper.”',
      'Behind you, Kamionka. Ahead of you, the arena, and a man called Magpie who takes anyone who can pay.',
    ] },
  ],
};

/** D1: what you take to Brackwater */
export const PROLOGUE_START: Dialogue = {
  id: 'prologue-start',
  start: 'cart',
  nodes: [
    {
      id: 'cart', speaker: 'Bartek',
      lines: ['*The cart jolts. Bartek nods at your bundle.* So what’s in there, then? A sword, or just a dream?'],
      choices: [
        { label: 'Grandfather’s old sword. It has seen worse.', effects: [{ kind: 'flag', flag: START_FLAG, value: 'sword' }], next: 'sword' },
        { label: 'My father’s cobbler hammer. It mends boots and heads.', effects: [{ kind: 'flag', flag: START_FLAG, value: 'hammer' }], next: 'hammer' },
        {
          label: 'Only a dream. And the money from the goat.',
          effects: [{ kind: 'flag', flag: START_FLAG, value: 'dream' }, { kind: 'gold', amount: 60 }, { kind: 'reputation', changes: { fame: 5 } }],
          next: 'dream',
        },
      ],
    },
    { id: 'sword', speaker: 'Bartek', lines: ['Rusty, but it’s a sword. The First Step started with less.'] },
    { id: 'hammer', speaker: 'Bartek', lines: ['A cobbler’s hammer in the arena. Adi will give odds on that, I promise you.'] },
    { id: 'dream', speaker: 'Bartek', lines: ['A dream and a purse. Spend the purse first. The dream lasts longer.'] },
  ],
};

/** the weapon each start puts in the hand (the dream buys its own) */
export const START_WEAPON: Readonly<Record<string, string>> = { sword: 'sword1', hammer: 'hammer1' };

/** the chosen start's weapon in the hero's hand (a dream leaves the hands as they are) */
export function applyStart(character: SavedCharacter): SavedCharacter {
  const start = flagOf(storyOf(character), START_FLAG);
  const weapon = typeof start === 'string' ? START_WEAPON[start] : undefined;
  if (!weapon) return character;
  return { ...character, hands: { ...character.hands, weapon }, look: { ...character.look, weapon } };
}

/** the festival plays before the first bout, once */
export const festivalDue = (character: SavedCharacter) => flagOf(storyOf(character), FESTIVAL_FLAG) !== true;
/** the road and D1 come after the first bout, once */
export const roadDue = (character: SavedCharacter) => flagOf(storyOf(character), START_FLAG) === undefined;
