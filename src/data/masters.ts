/**
 * The Masters of the Order of the Seventh Step and the technique each teaches (#295, docs/SCENARIUSZ.md 3),
 * and Ser Corvin Lach, who has taken their scrolls and fights with every technique.
 * Each Master's trial (#296, `core/trials.ts`): its rules, its bouts and the Book of Duels threshold it waits behind.
 */
import type { AiProfile } from '../core/ai';
import { TECHNIQUES } from '../core/techniques';
import type { TechniqueId } from '../core/techniques';
import { trialOpponentAttributes } from '../core/trials';
import type { Trial } from '../core/trials';
import type { StoryState } from '../core/story';
import type { Attributes } from '../core/types';
import type { WeaponFamily } from './weapons';

export interface Master {
  readonly id: string;
  readonly name: string;
  readonly place: string;
  /** weapon and style, as the story tells it */
  readonly style: string;
  /** the special rule of the Master's trial, as the Master puts it */
  readonly trial: string;
  readonly technique: TechniqueId;
  /** the trial's rules (#296) */
  readonly rules: Trial;
  /** who the hero faces in the trial's bouts: the Master (Hask, the Kindler) or the Master's chosen fighters */
  readonly opponent?: TrialOpponent;
}

/** the opponent of a trial's bouts, fought at the hero's level (`trialOpponentAttributes`) */
export interface TrialOpponent {
  readonly name: string;
  readonly profile: AiProfile;
  /** the shape of its attributes; grown to the hero's level */
  readonly attributes: Attributes;
  /** its attribute points over a gladiator's of the hero's level (tuned in docs/BALANS.md) */
  readonly edge: number;
  readonly family: WeaponFamily;
  /** a story flag that makes the trial easier (Hask showed the step first, #299): the edge with it */
  readonly easier?: { readonly flag: string; readonly value: string; readonly edge: number };
}

export const MASTERS: readonly Master[] = [
  {
    id: 'old-hask', name: 'Old Hask', place: 'the tavern in Brackwater', style: 'sword, a drunk unbeaten for 30 years',
    trial: 'Win a bout without stepping back once.', technique: 'feint_step',
    rules: { master: 'old-hask', technique: 'feint_step', gate: 'trial.old-hask', rules: ['no_retreat'], bouts: 1 },
    // Hask judges; Gerro fights (docs/SCENARIUSZ.md 6.3). Seen the step first, the trial is easier
    opponent: { name: 'Gerro', profile: 'aggressor', edge: 1.08, easier: { flag: 'hask.trial', value: 'shown', edge: 1.02 }, family: 'sword', attributes: { might: 6, agility: 7, precision: 8, guard: 6, vitality: 6, stamina: 5, charm: 7, arcana: 1 } },
  },
  {
    id: 'brann', name: 'Brann the Anvil', place: 'the forge in the Kragmoor mountains', style: 'hammer',
    trial: 'Cross the Flooded Mines and bring him their ore.', technique: 'stone_guard',
    rules: { master: 'brann', technique: 'stone_guard', gate: 'trial.brann', rules: [], bouts: 0, dungeon: 'flooded-mines' },
  },
  {
    id: 'sefa', name: 'Sefa of the Dunes', place: 'the oasis on the Red Sands', style: 'two daggers and the wind',
    trial: 'Three bouts in a sandstorm, without healing.', technique: 'sand_veil',
    rules: { master: 'sefa', technique: 'sand_veil', gate: 'trial.sefa', rules: ['sandstorm', 'no_healing'], bouts: 3 },
    opponent: { name: 'Dune Runner', profile: 'defender', edge: 0.85, family: 'spear', attributes: { might: 7, agility: 11, precision: 9, guard: 7, vitality: 7, stamina: 9, charm: 5, arcana: 2 } },
  },
  {
    id: 'kindler', name: 'The Kindler', place: 'the burnt chapel below Aurelon', style: 'a burning sword (Greek fire)',
    trial: 'A bout with a burning blade whose fire burns you too.', technique: 'burning_edge',
    rules: { master: 'kindler', technique: 'burning_edge', gate: 'trial.kindler', rules: ['own_fire'], bouts: 1 },
    opponent: { name: 'The Kindler', profile: 'aggressor', edge: 1.15, family: 'sword', attributes: { might: 11, agility: 9, precision: 10, guard: 10, vitality: 12, stamina: 10, charm: 6, arcana: 8 } },
  },
];

export const findMaster = (id: string) => MASTERS.find((m) => m.id === id);

/** who the hero faces in a Master's trial, at the hero's level; undefined for a trial without bouts */
export function trialOpponent(master: Master, level: number, story?: StoryState) {
  const o = master.opponent;
  if (!o) return undefined;
  const easier = o.easier && story?.flags[o.easier.flag] === o.easier.value;
  const edge = easier ? o.easier!.edge : o.edge;
  return { name: o.name, profile: o.profile, family: o.family, level, attributes: trialOpponentAttributes(o.attributes, level, edge) };
}

export const masterOf = (technique: TechniqueId) => MASTERS.find((m) => m.technique === technique)!;

/** Ser Corvin Lach, the Grey Hand (act 3-4): a famous duellist with the stolen scrolls; his AI uses every technique */
export const CORVIN_LACH: {
  readonly id: string;
  readonly name: string;
  readonly level: number;
  readonly profile: AiProfile;
  readonly attributes: Attributes;
  readonly family: WeaponFamily;
  readonly tier: number;
  readonly techniques: readonly TechniqueId[];
} = {
  id: 'corvin-lach',
  name: 'Ser Corvin Lach',
  level: 28,
  profile: 'aggressor',
  attributes: { might: 13, agility: 14, precision: 14, guard: 12, vitality: 14, stamina: 13, charm: 12, arcana: 6 },
  family: 'sword',
  tier: 9,
  techniques: TECHNIQUES,
};
