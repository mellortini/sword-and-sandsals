import { describe, expect, it } from 'vitest';
import { createCombat, getActionOptions } from '../core/combat';
import { LESSONS, afterAction, lessonTarget, meanwhileTarget } from './tutorialRules';

describe('the first bout’s lessons (#76)', () => {
  it('teaches closing in, striking, guarding and resting, in that order', () => {
    expect(LESSONS.map((l) => l.id)).toEqual(['close', 'strike', 'guard', 'rest']);
  });

  it('points at a button the bar offers now, or waits', () => {
    const far = getActionOptions(createCombat(1, { position: 2 }, { position: 18 }));
    expect(lessonTarget(LESSONS[0], far)).toBe('step_forward');
    // too far to strike: no button lit, Magpie says to close in
    expect(lessonTarget(LESSONS[1], far)).toBeUndefined();
    expect(LESSONS[1].wait).toBeTruthy();
    // meanwhile Forward is lit, to come within reach
    expect(meanwhileTarget(LESSONS[1], far)).toBe('step_forward');
    expect(meanwhileTarget(LESSONS[0], far)).toBeUndefined();
    const near = getActionOptions(createCombat(1, { position: 8 }, { position: 9 }));
    expect(lessonTarget(LESSONS[1], near)).toBe('normal');
    expect(lessonTarget(LESSONS[2], near)).toBe('block');
    expect(lessonTarget(LESSONS[3], near)).toBe('rest');
  });

  it('moves on only when the lesson’s action is taken; anything else keeps it', () => {
    expect(afterAction(0, 'jump')).toBe(1);
    expect(afterAction(1, 'taunt')).toBe(1);
    expect(afterAction(1, 'power')).toBe(2);
    expect(afterAction(2, undefined)).toBe(2);
    expect(afterAction(3, 'rest')).toBe(4);
    expect(afterAction(4, 'rest')).toBe(4);
  });
});
