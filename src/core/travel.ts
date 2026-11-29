/**
 * Travel on Bartek's cart (#68): where the hero is, which places are open, and what a trip costs. A trip takes 2-3
 * days of the calendar (#291) by its length, and gold; Bartek's line holds: the second trip on a road is cheaper.
 * Arriving somewhere new starts that place's act (Kragmoor: act 2). Kept in story flags: `travel.at` (where),
 * `travel.road.<a>-<b>` (trips made on a road).
 */
import { findPlace } from '../data/kingdom';
import type { KingdomPlace, PlaceId } from '../data/kingdom';
import { isKragmoorBout, isRedSandsBout, RED_SANDS_LADDER } from '../data/regions';
import { isTournamentBout } from '../data/tournament';
import { isRegionUnlocked } from './regions';
import type { SavedCharacter } from './save';
import { enterAct, flagOf, passTime, setFlag, storyOf } from './story';

export const HOME_PLACE: PlaceId = 'brackwater';
/** a trip's fare per day on the road; a road travelled before costs half */
export const FARE_PER_DAY = 15;

/** where the hero is now */
export function whereabouts(character: SavedCharacter): PlaceId {
  const at = flagOf(storyOf(character), 'travel.at');
  return typeof at === 'string' && findPlace(at) ? at as PlaceId : HOME_PLACE;
}

/** where a league bout is fought: Kragmoor's ladder (#67) in Kragmoor, Red Sands' (#69) in Red Sands, the rest in Brackwater */
export const boutPlace = (boutId: string): PlaceId => (isKragmoorBout(boutId) ? 'kragmoor' : isRedSandsBout(boutId) ? 'red-sands'
  : isTournamentBout(boutId) ? 'aurelon' : 'brackwater');

/** can the cart take the hero there */
export function placeOpen(character: SavedCharacter, place: KingdomPlace): boolean {
  const { act } = storyOf(character);
  switch (place.id) {
    case 'brackwater': return true;
    case 'kragmoor': return act >= 2 || isRegionUnlocked('kraftmoor', character);
    // the desert road opens with act 3, or once Kragmoor's champion falls (#69)
    case 'red-sands': return act >= 3 || isRegionUnlocked('redsands', character);
    // the capital opens with act 4, or once Red Sands' champion falls (#315)
    case 'aurelon': return act >= 4 || (character.leagueWins?.includes(RED_SANDS_LADDER.at(-1)!.id) ?? false);
    default: return act >= place.act;
  }
}

const roadKey = (a: PlaceId, b: PlaceId) => `travel.road.${[a, b].sort().join('-')}`;

/** has the hero been on the road between here and there before */
export function roadTravelled(character: SavedCharacter, to: PlaceId): boolean {
  return flagOf(storyOf(character), roadKey(whereabouts(character), to)) !== undefined;
}

/** days on the road between two places: the long roads take three */
export function roadDays(from: PlaceId, to: PlaceId): 2 | 3 {
  const [a, b] = [findPlace(from)!.at, findPlace(to)!.at];
  return Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.4 ? 3 : 2;
}

/** what Bartek asks for the trip: full the first time on a road, half after */
export function fare(character: SavedCharacter, to: PlaceId): number {
  const from = whereabouts(character);
  const full = roadDays(from, to) * FARE_PER_DAY;
  return roadTravelled(character, to) ? Math.ceil(full / 2) : full;
}

export type TravelRefusal = 'here' | 'closed' | 'gold';

/** why the hero cannot go there now, or null */
export function travelRefusal(character: SavedCharacter, to: PlaceId): TravelRefusal | null {
  const place = findPlace(to);
  if (!place) throw new RangeError(`No place ${to}.`);
  if (whereabouts(character) === to) return 'here';
  if (!placeOpen(character, place)) return 'closed';
  return character.gold < fare(character, to) ? 'gold' : null;
}

/** the trip: gold to Bartek, 2-3 days on the road, the hero arrives (and a new place starts its act) */
export function travel(character: SavedCharacter, to: PlaceId): SavedCharacter {
  const refusal = travelRefusal(character, to);
  if (refusal) throw new RangeError(`Cannot travel to ${to}: ${refusal}.`);
  const from = whereabouts(character);
  const key = roadKey(from, to);
  const paid = { ...character, gold: character.gold - fare(character, to) };
  const travelled = passTime(paid, 'travel', roadDays(from, to));
  let story = storyOf(travelled);
  const trips = flagOf(story, key);
  story = setFlag(setFlag(story, 'travel.at', to), key, (typeof trips === 'number' ? trips : 0) + 1);
  const act = findPlace(to)!.act;
  if (act > story.act) story = enterAct(story, act);
  return { ...travelled, story };
}
