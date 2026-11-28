/**
 * The first bout's lessons (#76): Magpie walks a new gladiator through the four things every bout needs — closing in,
 * striking, guarding, resting — one at a time, then lets them finish alone. Pure: which lesson is on, which button it
 * points at (when that action can be taken now), and when it is learned. The screen is `ui/tutorial.ts`.
 */
import type { ActionOption, CombatAction } from '../core/types';

export interface Lesson {
  readonly id: 'close' | 'strike' | 'guard' | 'rest';
  /** Magpie's words while the lesson is on */
  readonly line: string;
  /** the buttons it points at, best first; the first one that can be pressed now is lit */
  readonly actions: readonly CombatAction[];
  /** Magpie's words when it cannot be done yet */
  readonly wait?: string;
  /** the buttons that get it within reach meanwhile (lit with `wait`) */
  readonly meanwhile?: readonly CombatAction[];
}

export const LESSONS: readonly Lesson[] = [
  { id: 'close', line: 'Too far to hit anyone from there. Step forward, or jump if you feel lucky.', actions: ['step_forward', 'jump'] },
  {
    id: 'strike', line: 'Now hit him. The percent on the button is your chance to land it. Quick hits more often, power hurts more.',
    actions: ['normal', 'quick', 'power'], wait: 'Close in a little more: your blade has to reach him.', meanwhile: ['step_forward', 'jump'],
  },
  { id: 'guard', line: 'He hits back. Raise your guard when you expect a blow: a block can earn you a free counter.', actions: ['block'] },
  {
    id: 'rest', line: 'Every action costs energy, the blue flask. Rest to get it back, when he is not in your face.', actions: ['rest'],
  },
];

/** after the last lesson */
export const FREE_LINE = 'That’s all of it. Finish him, and remember the crowd likes a show.';

/** the button a lesson points at now: the first of its actions the bar offers */
export function lessonTarget(lesson: Lesson, options: readonly ActionOption[]): CombatAction | undefined {
  return lesson.actions.find((a) => options.some((o) => o.action === a));
}

/** while the lesson cannot be done: the button that gets there (Forward, to come within reach) */
export function meanwhileTarget(lesson: Lesson, options: readonly ActionOption[]): CombatAction | undefined {
  return lesson.meanwhile?.find((a) => options.some((o) => o.action === a));
}

/**
 * The lesson after an action: one of the lesson's actions learns it and the next one starts; anything else keeps it
 * (the player is free to do it their way). Returns the next lesson's index; `LESSONS.length` = done.
 */
export function afterAction(index: number, action: CombatAction | undefined): number {
  const lesson = LESSONS[index];
  if (!lesson || !action) return index;
  return lesson.actions.includes(action) ? index + 1 : index;
}
