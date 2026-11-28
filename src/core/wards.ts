/**
 * The ludus's wards (#301, docs/SCENARIUSZ.md 5.4): fighters of the school with traits, loyalty, morale, fatigue and
 * wounds. Recruits come from the market (cheap, raw), the tavern (mercenaries, dear), spared opponents and the story
 * (`data/recruits.ts`, joined through the dialogue flag `ward.<id>`, #292). A recruit is grown from a seed: the same
 * seed gives the same name, look, attributes and traits.
 *
 * `wardSetup` turns a ward into a combat `FighterSetup` (their bouts are AI against AI, `core/combat`); `afterWardBout`
 * and `wardWeek` move the numbers on. The ludus (#300) houses them: the barracks set how many.
 * Pure functions; the screen and the missions come later (#302, #305).
 */
import { ludusOf, roomValue } from './ludus';
import type { LudusState } from './ludus';
import { nextRandom } from './rng';
import type { SavedCharacter } from './save';
import { flagOf, storyOf } from './story';
import type { Attributes, FighterSetup } from './types';
import type { StatusResistances } from './status';
import type { Look } from '../rig/PaperRig';
import { ENEMY_EPITHETS, ENEMY_NAMES } from '../data/names';
import { GRUBY_MARKET_CHANCE, findStoryRecruit, STORY_RECRUITS } from '../data/recruits';
import type { StoryRecruit } from '../data/recruits';
import { RANDOM_TRAITS, TRAITS, TRAIT_RULES } from '../data/traits';
import type { TraitId } from '../data/traits';
import { WEAPON_FAMILIES } from '../data/weapons';
import type { WeaponFamily } from '../data/weapons';

export type WardSource = 'market' | 'tavern' | 'spared' | 'story';
export type WoundKind = 'light' | 'heavy' | 'lasting';

export interface Wound {
  readonly kind: WoundKind;
  /** days left to mend; a lasting wound never mends (Infinity is not saved: -1) */
  readonly days: number;
}

export interface Ward {
  readonly id: string;
  readonly name: string;
  readonly source: WardSource;
  readonly level: number;
  readonly experience: number;
  readonly attributes: Attributes;
  readonly family: WeaponFamily;
  readonly tier: number;
  readonly look: Look;
  readonly traits: readonly TraitId[];
  /** whom a ward with the grudge trait remembers */
  readonly grudge?: string;
  /** 0-100: below `LEAVES_BELOW` the ward walks out */
  readonly loyalty: number;
  /** 0-100 */
  readonly morale: number;
  /** 0-100: a tired ward fights with less health */
  readonly fatigue: number;
  readonly wounds: readonly Wound[];
}

export const LEAVES_BELOW = 10;
export const LASTING = -1;
/** days a wound takes to mend, before the infirmary */
export const WOUND_DAYS: Readonly<Record<Exclude<WoundKind, 'lasting'>, number>> = { light: 3, heavy: 10 };
/** health off for each wound while it lasts, in percent of the maximum */
export const WOUND_HEALTH: Readonly<Record<WoundKind, number>> = { light: 10, heavy: 25, lasting: 10 };

/** gold a recruit asks for, by source, per level */
export const RECRUIT_PRICE: Readonly<Record<Exclude<WardSource, 'story'>, number>> = { market: 20, tavern: 45, spared: 0 };
/** attribute points over or under a gladiator of the same level, by source */
const SOURCE_EDGE: Readonly<Record<WardSource, number>> = { market: -3, tavern: 3, spared: 0, story: 0 };

const roll = (state: { s: number }) => {
  const next = nextRandom(state.s);
  state.s = next.state;
  return next.value;
};
const pick = <T>(state: { s: number }, list: readonly T[]) => list[Math.floor(roll(state) * list.length)];

/** attribute points a gladiator of this level has (`core/progression`: 8 × 5, then 5 a level) */
const pointsAt = (level: number) => 40 + 5 * (level - 1);

/** spreads the points over a shape of attributes, by largest remainder (the same as the Masters' opponents) */
function growAttributes(shape: Readonly<Attributes>, total: number): Attributes {
  const keys = Object.keys(shape) as (keyof Attributes)[];
  const sum = keys.reduce((s, k) => s + Math.max(0, shape[k]), 0) || 1;
  const raw = keys.map((k) => (Math.max(0, shape[k]) / sum) * total);
  const out = Object.fromEntries(keys.map((k, i) => [k, Math.floor(raw[i])])) as unknown as Attributes;
  let left = total - keys.reduce((s, k) => s + out[k], 0);
  for (const i of keys.map((_, i) => i).sort((a, b) => (raw[b] % 1) - (raw[a] % 1))) {
    if (left-- <= 0) break;
    out[keys[i]] += 1;
  }
  return out;
}

/** gear tier that goes with a level (the leagues' fighters: tier ≈ level / 3) */
const tierAt = (level: number) => Math.min(10, Math.max(1, Math.round(level / 3)));

function lookFor(state: { s: number }, tier: number, family: WeaponFamily, build?: number, face?: number): Look {
  const d10 = () => Math.floor(roll(state) * 10);
  const piece = () => (roll(state) < 0.7 ? tier : 0);
  return {
    skin: d10(), face: face ?? d10(), hair: d10(), hairColor: d10(), beard: d10(),
    helmet: piece(), armor: Math.max(1, tier - 1), shoulders: piece(), greaves: piece(), boots: piece(),
    weapon: `${family}${tier}`, build: build ?? Math.floor(roll(state) * 3),
  };
}

export interface RecruitOffer {
  readonly ward: Ward;
  readonly price: number;
}

/**
 * A recruit grown from a seed at about the hero's level: name, look, weapon, attributes (market fighters a little
 * weaker, tavern mercenaries a little stronger) and one or two traits. A spared opponent comes with a grudge.
 */
export function generateRecruit(seed: number, source: Exclude<WardSource, 'story'>, level: number, grudge?: string): RecruitOffer {
  const state = { s: seed >>> 0 };
  const lv = Math.max(1, Math.min(30, Math.round(level) + (source === 'market' ? -1 : 0)));
  const family = pick(state, WEAPON_FAMILIES);
  const shape = Object.fromEntries(
    (['might', 'agility', 'precision', 'guard', 'vitality', 'stamina', 'charm', 'arcana'] as const)
      .map((k) => [k, k === 'arcana' ? 1 : k === 'charm' ? 2 + roll(state) * 2 : 4 + roll(state) * 5]),
  ) as unknown as Attributes;
  const traits: TraitId[] = [pick(state, RANDOM_TRAITS)];
  if (roll(state) < 0.4) {
    const second = pick(state, RANDOM_TRAITS);
    if (!traits.includes(second) && !(second === 'loyal' && traits.includes('greedy')) && !(second === 'greedy' && traits.includes('loyal'))) traits.push(second);
  }
  if (source === 'spared' && grudge) traits.unshift('grudge');
  const tier = tierAt(lv);
  const ward: Ward = {
    id: `${source}-${(seed >>> 0).toString(36)}`,
    name: `${pick(state, ENEMY_NAMES)} ${pick(state, ENEMY_EPITHETS)}`,
    source, level: lv, experience: 0,
    attributes: withTraits(growAttributes(shape, pointsAt(lv) + SOURCE_EDGE[source]), traits),
    family, tier, look: lookFor(state, tier, family), traits,
    ...(source === 'spared' && grudge && { grudge }),
    loyalty: Math.min(100, (source === 'tavern' ? 35 : source === 'spared' ? 25 : 50) + traitSum(traits, 'loyaltyStart')),
    morale: 50, fatigue: 0, wounds: [],
  };
  return { ward, price: RECRUIT_PRICE[source] * lv };
}

/** a story recruit as a ward (the same in every game: no seed) */
export function storyWard(recruit: StoryRecruit): Ward {
  const state = { s: [...recruit.id].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261) };
  const tier = tierAt(recruit.level);
  return {
    id: recruit.id, name: recruit.name, source: 'story', level: recruit.level, experience: 0,
    attributes: withTraits(growAttributes(recruit.attributes, pointsAt(recruit.level)), recruit.traits),
    family: recruit.family, tier, look: lookFor(state, tier, recruit.family, recruit.build, recruit.face),
    traits: [...recruit.traits], loyalty: recruit.loyalty, morale: 60, fatigue: 0, wounds: [],
  };
}

function withTraits(attributes: Attributes, traits: readonly TraitId[]): Attributes {
  const out = { ...attributes };
  for (const t of traits) for (const [k, v] of Object.entries(TRAIT_RULES[t].attributes ?? {})) {
    const key = k as keyof Attributes;
    out[key] = Math.max(0, out[key] + (v ?? 0));
  }
  return out;
}

const traitSum = (traits: readonly TraitId[], key: 'loyaltyStart' | 'loyaltyWeek' | 'winMorale' | 'showGold') =>
  traits.reduce((s, t) => s + (TRAIT_RULES[t][key] ?? 0), 0);

/**
 * The wards of a save: those kept, and any story recruit whose `ward.<id>` flag a dialogue has set but who is not in the
 * list yet. A dialogue's `loyalty.<id>` flag (a number, #292) is added to the story recruit's loyalty.
 */
export function wardsOf(character: SavedCharacter): Ward[] {
  const kept = [...(character.wards ?? [])];
  const story = storyOf(character);
  for (const recruit of STORY_RECRUITS) {
    if (flagOf(story, `ward.${recruit.id}`) !== true || kept.some((w) => w.id === recruit.id)) continue;
    const ward = storyWard(recruit);
    const extra = flagOf(story, `loyalty.${recruit.id}`);
    kept.push(typeof extra === 'number' ? { ...ward, loyalty: clamp100(ward.loyalty + extra) } : ward);
  }
  return kept;
}

/** how many wards the barracks house */
export const wardCapacity = (ludus: LudusState) => roomValue(ludus, 'barracks');

export type RecruitResult =
  | { readonly ok: true; readonly character: SavedCharacter }
  | { readonly ok: false; readonly reason: 'closed' | 'full' | 'gold' | 'already' };

/** take a recruit into the ludus, paid from the hero's gold */
export function recruit(character: SavedCharacter, offer: RecruitOffer): RecruitResult {
  const ludus = ludusOf(character);
  if (!ludus) return { ok: false, reason: 'closed' };
  const wards = wardsOf(character);
  if (wards.some((w) => w.id === offer.ward.id)) return { ok: false, reason: 'already' };
  if (wards.length >= wardCapacity(ludus)) return { ok: false, reason: 'full' };
  if (character.gold < offer.price) return { ok: false, reason: 'gold' };
  return { ok: true, character: { ...character, gold: character.gold - offer.price, ludus, wards: [...wards, offer.ward] } };
}

/**
 * Today's market (seeded by the story day): three recruits about the hero's level, and Piotr "Gruby" now and then
 * until he joins.
 */
export function marketOffers(character: SavedCharacter, seed: number): RecruitOffer[] {
  const day = storyOf(character).day;
  const base = (Math.imul(seed ^ day, 0x9e3779b1) >>> 0) || 1;
  const offers = [0, 1, 2].map((i) => generateRecruit(base + i * 7919, 'market', character.level));
  const state = { s: base ^ 0x5bd1e995 };
  const gruby = findStoryRecruit('gruby')!;
  if (!wardsOf(character).some((w) => w.id === gruby.id) && roll(state) * 100 < GRUBY_MARKET_CHANCE) {
    offers.push({ ward: { ...storyWard(gruby), source: 'market' }, price: RECRUIT_PRICE.market * gruby.level });
  }
  return offers;
}

const clamp100 = (v: number) => Math.max(0, Math.min(100, Math.round(v)));

/** the combat setup of a ward: wounds and fatigue cost health, traits give resistances */
export function wardSetup(ward: Ward, maxHealth: number): FighterSetup {
  const resistances: { -readonly [K in keyof StatusResistances]: StatusResistances[K] } = {};
  for (const t of ward.traits) for (const [k, v] of Object.entries(TRAIT_RULES[t].resistances ?? {})) {
    const key = k as keyof StatusResistances;
    resistances[key] = Math.min(100, (resistances[key] ?? 0) + (v ?? 0));
  }
  const lost = ward.wounds.reduce((s, w) => s + WOUND_HEALTH[w.kind], 0) + ward.fatigue / 4;
  const health = Math.max(1, Math.round(maxHealth * (1 - Math.min(80, lost) / 100)));
  return {
    name: ward.name, level: ward.level, attributes: ward.attributes, weapon: `${ward.family}${ward.tier}`,
    statusResistances: resistances, health,
  };
}

/** a ward yields at this share of health (cowards); 0 = fights to the end */
export const yieldsBelow = (ward: Ward) => Math.max(0, ...ward.traits.map((t) => TRAIT_RULES[t].yieldsBelow ?? 0));

/**
 * After a ward's bout: morale up on a win (more for the crowd-hungry), down on a loss; fatigue up; and a wound,
 * the likelier the lower the health left (`roll` 0-1 decides it and its kind).
 */
export function afterWardBout(ward: Ward, won: boolean, healthShare: number, roll01: number): Ward {
  const morale = clamp100(ward.morale + (won ? 8 + traitSum(ward.traits, 'winMorale') : -10));
  const fatigue = clamp100(ward.fatigue + 25);
  const cut = ward.traits.reduce((p, t) => p * ((TRAIT_RULES[t].woundChance ?? 100) / 100), 1);
  const chance = Math.max(0, 0.6 - Math.max(0, healthShare)) * cut;
  if (roll01 >= chance) return { ...ward, morale, fatigue };
  const kind: WoundKind = roll01 < chance * 0.08 ? 'lasting' : roll01 < chance * 0.4 ? 'heavy' : 'light';
  const wound: Wound = { kind, days: kind === 'lasting' ? LASTING : WOUND_DAYS[kind] };
  return { ...ward, morale, fatigue, wounds: [...ward.wounds, wound] };
}

/** experience a ward needs for the next level (gentler than the hero's) */
export const wardExperienceFor = (level: number) => 60 * level;

/**
 * A week in the ludus: the training yard teaches, the kitchen cheers, rest takes fatigue off, wounds mend (a week of
 * days each, and the infirmary's level of them, the longest first, a week more), and loyalty drifts: up while morale is
 * high, down while it is low, and by the traits. A lasting wound stays.
 */
export function wardWeek(ward: Ward, ludus: LudusState): Ward {
  const rate = ward.traits.reduce((p, t) => p * ((TRAIT_RULES[t].experience ?? 100) / 100), 1);
  let experience = ward.experience + Math.round(roomValue(ludus, 'training') * rate);
  let level = ward.level;
  while (level < 30 && experience >= wardExperienceFor(level)) {
    experience -= wardExperienceFor(level);
    level += 1;
  }
  const attributes = level > ward.level ? growAttributes(ward.attributes, pointsAt(level) + (ward.source === 'market' ? -3 : ward.source === 'tavern' ? 3 : 0)) : ward.attributes;
  const morale = clamp100(ward.morale + roomValue(ludus, 'kitchen') + (ward.morale < 50 ? 2 : 0));
  const loyalty = clamp100(ward.loyalty + (morale >= 60 ? 2 : morale < 30 ? -5 : 0) + traitSum(ward.traits, 'loyaltyWeek'));
  let mends = roomValue(ludus, 'infirmary');
  const order = [...ward.wounds].sort((a, b) => b.days - a.days);
  const wounds = order.flatMap((w) => {
    if (w.days === LASTING) return [w];
    const days = w.days - 7 - (mends-- > 0 ? 7 : 0);
    return days > 0 ? [{ ...w, days }] : [];
  });
  return { ...ward, level, experience, attributes, morale, loyalty, fatigue: clamp100(ward.fatigue - 40), wounds };
}

/** the wards' board a week, in units of `BOARD_PER_WARD` (a glutton eats twice) */
export const boardUnits = (wards: readonly Ward[]) =>
  wards.reduce((s, w) => s + w.traits.reduce((p, t) => p * (TRAIT_RULES[t].board ?? 1), 1), 0);

/** gold the showmen bring the show arena a week (Ledger Day `otherIncome`) */
export const showmenGold = (wards: readonly Ward[]) => wards.reduce((s, w) => s + traitSum(w.traits, 'showGold'), 0);

/** the wards who walk out: loyalty under `LEAVES_BELOW` */
export const leaving = (wards: readonly Ward[]) => wards.filter((w) => w.loyalty < LEAVES_BELOW);

export function isWard(value: unknown): value is Ward {
  if (typeof value !== 'object' || value === null) return false;
  const w = value as Record<string, unknown>;
  const n = (v: unknown, min = 0, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(v) && (v as number) >= min && (v as number) <= max;
  return typeof w.id === 'string' && w.id.length > 0 && w.id.length <= 64 && typeof w.name === 'string' && w.name.length <= 80
    && ['market', 'tavern', 'spared', 'story'].includes(w.source as string)
    && n(w.level, 1, 30) && n(w.experience) && n(w.tier, 1, 10)
    && typeof w.attributes === 'object' && w.attributes !== null && Object.values(w.attributes).every((v) => n(v))
    && (WEAPON_FAMILIES as readonly string[]).includes(w.family as string)
    && typeof w.look === 'object' && w.look !== null
    && Array.isArray(w.traits) && w.traits.every((t) => (TRAITS as readonly string[]).includes(t))
    && (w.grudge === undefined || typeof w.grudge === 'string')
    && n(w.loyalty, 0, 100) && n(w.morale, 0, 100) && n(w.fatigue, 0, 100)
    && Array.isArray(w.wounds) && w.wounds.every((x: unknown) => typeof x === 'object' && x !== null
      && ['light', 'heavy', 'lasting'].includes((x as Wound).kind) && Number.isSafeInteger((x as Wound).days) && (x as Wound).days >= LASTING);
}
