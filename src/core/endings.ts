/**
 * The endings of "The Seventh Step" (#317, docs/SCENARIUSZ.md "Zakończenia"), after the Great Tournament's final.
 * The last choice (`ending.choice`, the dialogue after the final) and the story so far decide which:
 * - The New Order: the title taken, a ludus of level 3 (its rooms at 2.5 or more on average) and 3+ wards with
 *   loyalty 80 or more: the ludus becomes the new Order. The best, full ending;
 * - The Old Order: the title taken, Order (`order`) 30 or more: the Masters take the hero in;
 * - The Free Blade: the title refused, or taken without the Order's trust: a legend on the hero's own account;
 * - The Grey Hand: Corvin's scrolls taken: his method, a dark epilogue;
 * - the final lost: Corvin is named Master; "next year". Not final: the hero may fight the final again.
 * The ending is written to `ending`; Corvin before a court (`corvin.evidence` or `hale.letter`) colours the epilogue.
 *
 * New Game+: a new gladiator from Kamionka; the old hero teaches in the ludus (`ng.mentor`), and the new one starts
 * with a purse by how the old story ended (`NG_GOLD`).
 */
import { ludusOf } from './ludus';
import type { SavedCharacter } from './save';
import { flagOf, setFlag, storyOf } from './story';
import { wardsOf } from './wards';

export type EndingId = 'new-order' | 'old-order' | 'free-blade' | 'grey-hand' | 'lost';
export type LastChoice = 'accept' | 'refuse' | 'scrolls';

export const ENDING_FLAG = 'ending';
export const ORDER_NEEDED = 30;
export const LOYAL_WARDS_NEEDED = 3;
export const LOYALTY_NEEDED = 80;

/** the ludus's level: its rooms' average, rounded */
export function ludusLevel(character: SavedCharacter): number {
  const ludus = ludusOf(character);
  if (!ludus) return 0;
  const levels = Object.values(ludus.rooms);
  return Math.round(levels.reduce((s, l) => s + l, 0) / levels.length);
}

/** the New Order's conditions: a ludus of level 3 and enough loyal wards */
export const newOrderReady = (character: SavedCharacter) =>
  ludusLevel(character) >= 3 && wardsOf(character).filter((w) => w.loyalty >= LOYALTY_NEEDED).length >= LOYAL_WARDS_NEEDED;

/** the ending the last choice leads to, with the story as it stands */
export function endingFor(character: SavedCharacter, choice: LastChoice): Exclude<EndingId, 'lost'> {
  if (choice === 'scrolls') return 'grey-hand';
  if (choice === 'refuse') return 'free-blade';
  if (newOrderReady(character)) return 'new-order';
  return storyOf(character).reputation.order >= ORDER_NEEDED ? 'old-order' : 'free-blade';
}

/** Corvin stands before a court: the Crypts' ledgers or Hale's letter */
export const corvinTried = (character: SavedCharacter) => {
  const story = storyOf(character);
  return flagOf(story, 'corvin.evidence') === true || flagOf(story, 'hale.letter') === true;
};

/** the ending written into the story */
export const withEnding = (character: SavedCharacter, ending: EndingId): SavedCharacter =>
  ({ ...character, story: setFlag(storyOf(character), ENDING_FLAG, ending) });

export const endingOf = (character: SavedCharacter): EndingId | undefined => {
  const value = flagOf(storyOf(character), ENDING_FLAG);
  return typeof value === 'string' ? value as EndingId : undefined;
};

/** what New Game+ keeps of the old hero */
export interface Legacy {
  readonly name: string;
  readonly level: number;
  readonly ending: EndingId;
}

/** the new gladiator's purse by how the old story ended: a lost final leaves the most to prove */
export const NG_GOLD: Readonly<Record<EndingId, number>> = { 'new-order': 80, 'old-order': 60, 'free-blade': 60, 'grey-hand': 40, lost: 150 };

export const legacyOf = (character: SavedCharacter): Legacy | undefined => {
  const ending = endingOf(character);
  return ending ? { name: character.name, level: character.level, ending } : undefined;
};

/** a new gladiator from Kamionka with the old hero as the ludus's teacher */
export function newGamePlus(fresh: SavedCharacter, legacy: Legacy): SavedCharacter {
  const story = setFlag(setFlag(storyOf(fresh), 'ng.mentor', legacy.name), 'ng.ending', legacy.ending);
  return { ...fresh, gold: fresh.gold + NG_GOLD[legacy.ending], story };
}

const LEGACY_KEY = 'folded-glory.legacy';

/** the old hero handed to the character creator (New Game+), kept until the new gladiator is made */
export function storeLegacy(legacy: Legacy, storage: Pick<Storage, 'setItem'> = localStorage) {
  storage.setItem(LEGACY_KEY, JSON.stringify(legacy));
}

export function takeLegacy(storage: Pick<Storage, 'getItem' | 'removeItem'> = localStorage): Legacy | undefined {
  const raw = storage.getItem(LEGACY_KEY);
  if (!raw) return undefined;
  storage.removeItem(LEGACY_KEY);
  try {
    const value = JSON.parse(raw) as Partial<Legacy>;
    return typeof value.name === 'string' && typeof value.level === 'number' && typeof value.ending === 'string' && value.ending in NG_GOLD
      ? { name: value.name, level: value.level, ending: value.ending as EndingId } : undefined;
  } catch {
    return undefined;
  }
}

/** the legacy waiting for the creator, without taking it */
export function peekLegacy(storage: Pick<Storage, 'getItem'> = localStorage): string | undefined {
  const raw = storage.getItem(LEGACY_KEY);
  try {
    return raw ? (JSON.parse(raw) as Legacy).name : undefined;
  } catch {
    return undefined;
  }
}
