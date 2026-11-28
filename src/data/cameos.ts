/**
 * The creators' cameos (#311, docs/SCENARIUSZ.md 3, "Easter eggi twórców"): the whole crew comes from the hero's own
 * Kamionka. Only first names and nicknames, never surnames, dates or pictures; nobody in the game says who they are.
 */

/** the First Step's tablet, first in the Hall of Fame */
export const FIRST_STEP_TABLET = {
  title: 'The First Step',
  lines: [
    'First of the Order of the Seventh Step. Born in Kamionka, a cobbler’s son.',
    'Never lost a bout he chose to fight. Never fought one he could talk his way out of.',
  ],
} as const;

/** carved on the plinth of his statue on the Brackwater forum */
export const FIRST_STEP_MONUMENT = '“The seventh step is the one you take after the other six have failed.” — Kamionka remembers.';

/** someone raises a cup in the tavern: "To Mat!" */
export const TAVERN_TOAST = 'Someone by the fire raises a cup: “To Mat!” Half the tavern answers before they know why.';

/** Magpie on his first year, the seven names carved in the yard wall */
export const MAGPIE_ON_THE_WALL = '“Best class I ever had. Worst cooks.” — Magpie';

/** Gruby in the ludus kitchen, once he has joined */
export const GRUBY_KITCHEN = 'Piotr “Gruby” runs the pot: the stew is thick enough to stand a spoon in.';

/** the herald's name for the hero: wrong at first, right once the hero has made one (Fame `HERALD_KNOWS`) */
export const HERALD_KNOWS = 40;

/**
 * Łukasz the Herald calls the hero to the sand, and gets the name wrong until the hero is famous: a letter swapped, an
 * extra one, the wrong end, the same way each time for the same bout count.
 */
export function heraldName(name: string, fame: number, bouts: number): string {
  if (fame >= HERALD_KNOWS || name.length < 3) return name;
  const word = name.split(' ')[0];
  const wrongs = [
    () => word.slice(0, 1) + word.slice(2, 3) + word.slice(1, 2) + word.slice(3),
    () => `${word}${word.at(-1)}o`,
    () => `${word.slice(0, -1)}us`,
    () => `${word.slice(0, 2)}${word.slice(1)}`,
  ];
  return wrongs[Math.abs(bouts) % wrongs.length]();
}
