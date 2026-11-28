/**
 * Fabian the Lute's song (#312, docs/SCENARIUSZ.md 5.9): between the acts he sings what the hero did, verse by verse,
 * each verse picked by what the save says. Act 1's song starts as a joke and ends as a ballad. `core/song.ts` picks.
 * Every verse is two subtitle lines; `{name}`, `{weapon}` and `{champion}` are filled in.
 */
import type { SongContext } from '../core/song';

export interface Verse {
  readonly when: (c: SongContext) => boolean;
  readonly lines: readonly [string, string];
}

/** each stanza is a pool: the first verse whose `when` holds is sung */
export const ACT1_SONG: readonly (readonly Verse[])[] = [
  // the village and the goat
  [
    { when: (c) => c.start === 'dream', lines: ['From Kamionka came {name}, with a dream and not a coin,', 'sold the goat, kept the rope, and the rope was all the loin.'] },
    { when: (c) => c.start === 'hammer', lines: ['From Kamionka came {name} with his father’s cobbler hammer,', 'sold the goat to buy the road, and the goat would not stop the clamour.'] },
    { when: () => true, lines: ['From Kamionka came {name}, swapped a goat for a sword,', 'and the goat, I am told, has the better reward.'] },
  ],
  // the weapon
  [
    { when: (c) => c.weapon === 'hammer', lines: ['In Brackwater they laughed at the hammer and the hand,', 'then they swept up their teeth from the arena sand.'] },
    { when: (c) => c.weapon === 'spear', lines: ['With a spear like a fishing pole, longer than his name,', 'he kept the whole of Brackwater an arm’s length from the game.'] },
    { when: (c) => c.weapon === 'axe', lines: ['With an axe for the firewood and a woodsman’s swing,', 'he split the Bronze league open like a log in the spring.'] },
    { when: (c) => c.weapon === 'trident', lines: ['With a net and a trident like a fisherman astray,', 'he caught himself a champion and threw the rest away.'] },
    { when: () => true, lines: ['With a {weapon} and a borrowed shield, the herald got his name wrong,', 'the crowd laughed at the first bout, and stopped laughing before long.'] },
  ],
  // the thumb over the champions
  [
    { when: (c) => c.spared.includes('Quintus the First Blade'), lines: ['Old Quintus knelt in the sand and waited for the blade,', 'but {name} gave him his hand, and now he trains the brigade.'] },
    { when: (c) => c.spared.length > 1, lines: ['He spared the fallen champions, one and then one more,', 'and half of them now eat his bread behind the ludus door.'] },
    { when: (c) => c.spared.length === 1, lines: ['When {champion} fell, the stands cried out for blood,', 'but {name} lowered the sword and let mercy be good.'] },
    { when: (c) => c.finished.length > 0, lines: ['When {champion} fell, the stands cried out for blood,', 'and {name} gave them all of it, and the sand drank the flood.'] },
    { when: () => true, lines: ['He beat the champions of the port, the gilded and the grey,', 'and every one of them got up and limped the other way.'] },
  ],
  // Ser Corvin's contract
  [
    { when: (c) => c.corvin === 'sold', lines: ['Then a peacock in a golden cloak bought him with a smile,', 'and {name} took the silver, and walked behind him for a while.'] },
    { when: (c) => c.corvin === 'mocked', lines: ['Then a peacock in a golden cloak came to buy him whole,', 'and {name} asked the stands who brought it. Corvin lost a little soul.'] },
    { when: (c) => c.corvin === 'refused', lines: ['Then a peacock in a golden cloak came with a contract and a pen,', 'and {name} said: not for sale. The peacock smiled. Remember when.'] },
    { when: () => true, lines: ['A peacock in a golden cloak watched him from the stands,', 'and counted all the champions he keeps in his hands.'] },
  ],
  // Mirra's jar
  [
    { when: (c) => c.mirra === 'bought', lines: ['And down by Mirra’s counter, where the lamp oil never burns,', 'he bought a jar of something that the King’s law never learns.'] },
    { when: (c) => c.mirra === 'informed', lines: ['And down by Mirra’s counter, he called the watch that day;', 'now Mirra sits in irons, and the port looks the other way.'] },
    { when: () => true, lines: ['And down by Mirra’s counter there’s a jar under the board,', 'he left it where it slept. Some fires are better ignored.'] },
  ],
  // the Order
  [
    { when: (c) => c.feintStep, lines: ['An old drunk in the corner taught him how to step,', 'the step after the step they expect. Hask still owes the debt.'] },
    { when: () => true, lines: ['An old drunk in the corner swears the Order still is real,', 'four old fools and four old scrolls, and one of them is his to steal.'] },
  ],
  // the close: from a joke to a ballad
  [
    { when: (c) => c.fame >= 30, lines: ['So raise your cups to {name}, who came for a goat’s worth of fame,', 'and the whole of Brackwater now sings it. Even the herald knows his name.'] },
    { when: (c) => c.fame <= -10, lines: ['So raise your cups to {name}, though the stands still boo and hiss:', 'the road goes north to Kragmoor, and the north won’t care for this.'] },
    { when: () => true, lines: ['So raise your cups to {name}, small letters in the book,', 'the road goes north to Kragmoor. Come back, lad. Let them look.'] },
  ],
];
