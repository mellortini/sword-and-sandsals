import { describe, expect, it } from 'vitest';
import { newStory, setFlag } from '../core/story';
import type { SavedCharacter } from '../core/save';
import { winTrial } from '../core/trials';
import { findMaster, trialOpponent } from '../data/masters';
import { haskCorner } from './haskRules';

const hero = (leagueWins: string[], flags: Record<string, string | boolean> = {}) => {
  let story = newStory();
  for (const [k, v] of Object.entries(flags)) story = setFlag(story, k, v);
  return { leagueWins, story } as unknown as SavedCharacter;
};
const bronze = ['quay-rookie', 'bronze-champion'];
const many = ['quay-rookie', 'bronze-champion', 'silver-bell', 'legend-champion'];

describe('Old Hask in the tavern (#299)', () => {
  it('comes after the Bronze champion falls', () => {
    expect(haskCorner(hero([]))).toEqual({ kind: 'absent' });
    expect(haskCorner(hero(bronze))).toEqual({ kind: 'talk' });
  });

  it('waits for the Book of Duels once the offer is taken', () => {
    expect(haskCorner(hero(bronze, { 'hask.trial': 'accepted' }))).toEqual({ kind: 'closed', value: 3, need: 10 });
    expect(haskCorner(hero(many, { 'hask.trial': 'accepted' }))).toEqual({ kind: 'ready', shown: false });
    expect(haskCorner(hero(many, { 'hask.trial': 'shown' }))).toEqual({ kind: 'ready', shown: true });
  });

  it('tells the truth once after the trial is won', () => {
    const won = { ...hero(many, { 'hask.trial': 'accepted' }) };
    const after = { ...won, story: winTrial(won.story!, findMaster('old-hask')!.rules) } as SavedCharacter;
    expect(haskCorner(after)).toEqual({ kind: 'truth' });
    expect(haskCorner({ ...after, story: setFlag(after.story!, 'hask.truth') })).toEqual({ kind: 'done' });
  });
});

describe('Gerro, Hask’s trial opponent (#299)', () => {
  it('is a little weaker when Hask showed the step first', () => {
    const hask = findMaster('old-hask')!;
    const points = (story?: SavedCharacter['story']) =>
      Object.values(trialOpponent(hask, 6, story)!.attributes).reduce((s, v) => s + v, 0);
    expect(trialOpponent(hask, 6)!.name).toBe('Gerro');
    expect(points(setFlag(newStory(), 'hask.trial', 'shown'))).toBeLessThan(points(setFlag(newStory(), 'hask.trial', 'accepted')));
  });
});
