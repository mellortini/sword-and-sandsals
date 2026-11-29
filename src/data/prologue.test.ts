import { describe, expect, it } from 'vitest';
import { choose, dialogueProblems } from '../core/dialogue';
import type { SavedCharacter } from '../core/save';
import { newStory, setFlag } from '../core/story';
import { DEFAULT_LOOK } from '../rig/PaperRig';
import { PROLOGUE_FESTIVAL, PROLOGUE_ROAD, PROLOGUE_START, START_FLAG, applyStart, festivalDue, roadDue } from './prologue';
import { composeSong } from '../core/song';

const pictures = Object.keys(import.meta.glob('../../assets/story/*.jpg')).map((p) => p.replace('../../assets/', ''));
const hero = (): SavedCharacter => ({
  name: 'Mat', level: 1, experience: 0, gold: 50, inventory: [], look: DEFAULT_LOOK,
  attributes: { might: 6, agility: 6, precision: 6, guard: 6, vitality: 6, stamina: 5, charm: 3, arcana: 2 }, story: newStory(),
});

describe('the prologue in Kamionka (#297)', () => {
  it('shows pictures that exist, with lines that fit a subtitle', () => {
    for (const scene of [PROLOGUE_FESTIVAL, PROLOGUE_ROAD]) for (const shot of scene.shots) {
      expect(pictures).toContain(shot.image);
      for (const l of shot.lines) expect(l.length).toBeLessThan(140);
    }
    expect(dialogueProblems(PROLOGUE_START)).toEqual([]);
  });

  it('D1: the sword, the hammer, or a dream with gold and Fame', () => {
    const pick = (i: number) => {
      const r = choose(hero(), PROLOGUE_START, 'cart', i, 0);
      if (!r.ok) throw new Error();
      return applyStart(r.character);
    };
    expect(pick(0)).toMatchObject({ hands: { weapon: 'sword1' }, look: { weapon: 'sword1' } });
    expect(pick(1)).toMatchObject({ hands: { weapon: 'hammer1' }, look: { weapon: 'hammer1' } });
    const dream = pick(2);
    expect(dream.gold).toBe(110);
    expect(dream.story!.reputation.fame).toBe(5);
    expect(dream.hands).toBeUndefined();
    // the song of act 1 remembers it
    expect(composeSong(dream)[0]).toContain('dream');
  });

  it('each part plays once', () => {
    expect(festivalDue(hero())).toBe(true);
    expect(roadDue(hero())).toBe(true);
    const after = { ...hero(), story: setFlag(setFlag(newStory(), 'prologue.festival'), START_FLAG, 'sword') };
    expect(festivalDue(after)).toBe(false);
    expect(roadDue(after)).toBe(false);
  });
});
