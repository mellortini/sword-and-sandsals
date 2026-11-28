/**
 * The crowd's thumb (#304, docs/SCENARIUSZ.md act 1 and 5.4): after a league champion falls for the first time the
 * stands show their wish, thumb up or down (the likelier up with the hero's Fame and the favour won in the bout), and the
 * hero decides: spare or finish. Going with the crowd wins a little Fame, going against it costs some.
 *
 * A spared champion may join the ludus (a Charm check, easier when the crowd wanted mercy): then the champion waits on
 * the list of recruits (`SavedCharacter.spared`) until the barracks have room (`recruitSpared`). If the check fails the
 * champion leaves with a grudge and comes back as the nemesis (#209). Quintus, spared, is the story's recruit (he
 * becomes the school's trainer); finished, he costs Order and wins Fame, as the story says.
 * Pure functions; `ui/thumb.ts` asks, the arena calls `decideThumb`.
 */
import { checkChance } from './dialogue';
import type { League } from './leagues';
import { rememberNemesis } from './nemesis';
import type { NemesisOrigin } from './nemesis';
import type { SavedCharacter } from './save';
import { resolveAttributes } from './stats';
import { changeReputation, setFlag, storyOf } from './story';
import type { CombatEvent, CombatState } from './types';
import { recruit, storyWard } from './wards';
import type { Ward } from './wards';
import { PULPPORT_LEAGUES } from '../data/leagues';
import type { PulpportBout } from '../data/leagues';
import { findStoryRecruit } from '../data/recruits';
import { WEAPON_FAMILIES } from '../data/weapons';
import type { WeaponFamily } from '../data/weapons';
import { DEFAULT_LOOK } from '../rig/PaperRig';

export type Thumb = 'up' | 'down';
export type ThumbChoice = 'spare' | 'finish';

/** how many recruits may wait on the list */
export const MAX_SPARED = 12;
/** Charm points over the check when the crowd wanted mercy */
export const CROWD_MERCY_BONUS = 2;

const champions = (): readonly (readonly [League, PulpportBout])[] =>
  (Object.entries(PULPPORT_LEAGUES) as [League, readonly PulpportBout[]][]).flatMap(([league, bouts]) =>
    bouts.filter((b) => b.champion).map((b) => [league, b] as const));

/** the champion's bout and its league, by bout id */
export function championBout(id: string | undefined): { readonly league: League; readonly bout: PulpportBout } | undefined {
  const found = champions().find(([, b]) => b.id === id);
  return found && { league: found[0], bout: found[1] };
}

/** percent the crowd wants mercy: half the Fame and half the favour over 50, kept within 10-90 */
export function mercyChance(fame: number, favour: number): number {
  return Math.max(10, Math.min(90, Math.round(50 + fame / 2 + (favour - 50) / 2)));
}

/** the crowd's wish, from a roll 0-1 */
export const crowdThumb = (fame: number, favour: number, roll01: number): Thumb => (roll01 * 100 < mercyChance(fame, favour) ? 'up' : 'down');

/** the Charm check a spared champion's joining takes: harder for a greater champion */
export const joinDifficulty = (bout: PulpportBout) => 5 + Math.round(bout.level / 4);

/** percent a spared champion joins the ludus */
export function joinChance(character: SavedCharacter, bout: PulpportBout, thumb: Thumb): number {
  const charm = character.attributes.charm + (thumb === 'up' ? CROWD_MERCY_BONUS : 0);
  return checkChance({ ...character, attributes: { ...character.attributes, charm } }, { attribute: 'charm', difficulty: joinDifficulty(bout) });
}

/** the champion as a ward: the bout's own attributes, weapon and look */
export function championWard(bout: PulpportBout): Ward {
  if (bout.id === 'legend-champion') return { ...storyWard(findStoryRecruit('quintus')!), source: 'spared' };
  const equipment = bout.setup.equipment ?? {};
  const match = /^([a-z]+)(\d+)$/.exec(equipment.weapon ?? '');
  const family: WeaponFamily = match && (WEAPON_FAMILIES as readonly string[]).includes(match[1]) ? match[1] as WeaponFamily : 'sword';
  const tier = Math.max(1, Math.min(10, Number(match?.[2] ?? 1)));
  return {
    id: `spared-${bout.id}`, name: bout.name, source: 'spared', level: bout.level, experience: 0,
    attributes: resolveAttributes(bout.setup.attributes), family, tier,
    look: {
      ...DEFAULT_LOOK, ...bout.appearance, weapon: `${family}${tier}`,
      helmet: equipment.helmet ?? 0, armor: equipment.armor ?? 0, shoulders: equipment.shoulders ?? 0,
      greaves: equipment.greaves ?? 0, boots: equipment.boots ?? 0,
    },
    traits: ['crowd-hungry'], loyalty: 30, morale: 40, fatigue: 0, wounds: [],
  };
}

export type ThumbResult = 'joins' | 'nemesis' | 'finished';

export interface ThumbOutcome {
  readonly result: ThumbResult;
  readonly character: SavedCharacter;
  readonly notice: { readonly title: string; readonly text: string };
}

/**
 * The hero's choice over a beaten champion. `roll01` decides the Charm check of a spared one; the bout's state and
 * events, and the fight id, are what the nemesis memory needs when the spared champion leaves with a grudge.
 */
export function decideThumb(
  character: SavedCharacter, boutId: string, choice: ThumbChoice, thumb: Thumb, roll01: number,
  fight: { readonly id: string; readonly seed: number; readonly state: CombatState; readonly events: readonly CombatEvent[] },
): ThumbOutcome | undefined {
  const found = championBout(boutId);
  if (!found) return undefined;
  const { bout, league } = found;
  const withCrowd = (choice === 'spare') === (thumb === 'up');
  const quintus = bout.id === 'legend-champion';
  let story = storyOf(character);
  story = changeReputation(story, { fame: withCrowd ? 3 : -5 });

  if (choice === 'finish') {
    story = setFlag(changeReputation(story, quintus ? { fame: 10, order: -10 } : { fame: 2, order: -2 }), `finished.${bout.id}`);
    return {
      result: 'finished', character: { ...character, story },
      notice: { title: `${bout.name} is finished`, text: withCrowd ? 'The stands roar. They wanted it.' : 'The stands go quiet. They wanted mercy.' },
    };
  }

  story = setFlag(changeReputation(story, { order: quintus ? 5 : 2 }), `spared.${bout.id}`);
  if (roll01 * 100 < joinChance(character, bout, thumb)) {
    const list = character.spared ?? [];
    const ward = championWard(bout);
    const spared = list.some((w) => w.id === ward.id) ? list : [...list, ward].slice(-MAX_SPARED);
    return {
      result: 'joins', character: { ...character, story, spared },
      notice: {
        title: `${bout.name} will fight for your school`,
        text: quintus ? 'Quintus will train your wards, when the ludus has a bed for him.' : 'Waiting on your list of recruits until the barracks have room.',
      },
    };
  }
  const origin: NemesisOrigin = {
    id: `champion-${bout.id}`, seed: fight.seed >>> 0, level: bout.level, league, appearance: bout.appearance,
  };
  const nemesis = rememberNemesis(character.nemesis, origin, fight.id, fight.state, fight.events, true);
  return {
    result: 'nemesis', character: { ...character, story, ...(nemesis && { nemesis }) },
    notice: { title: `${bout.name} walks away`, text: 'Spared, and shamed by it. The arena has not seen the last of that face.' },
  };
}

export type SparedResult =
  | { readonly ok: true; readonly character: SavedCharacter }
  | { readonly ok: false; readonly reason: 'closed' | 'full' | 'gold' | 'already' | 'missing' };

/** take a spared champion from the list into the ludus: free, if the barracks have room */
export function recruitSpared(character: SavedCharacter, wardId: string): SparedResult {
  const ward = character.spared?.find((w) => w.id === wardId);
  if (!ward) return { ok: false, reason: 'missing' };
  const done = recruit(character, { ward, price: 0 });
  if (!done.ok) return done;
  return { ok: true, character: { ...done.character, spared: (character.spared ?? []).filter((w) => w.id !== wardId) } };
}
