import { describe, expect, it } from 'vitest';
import type { SavedCharacter } from './save';
import { composeSong, songContext, songScene } from './song';
import { changeReputation, newStory, setFlag } from './story';
import type { StoryState } from './story';
import { techniqueFlag } from './techniques';
import { ACT1_SONG } from '../data/song';
import { DEFAULT_LOOK } from '../rig/PaperRig';

const hero = (story: StoryState = newStory(), change: Partial<SavedCharacter> = {}): SavedCharacter => ({
  name: 'Mat', level: 30, experience: 0, gold: 0, inventory: [], look: DEFAULT_LOOK,
  attributes: { might: 5, agility: 5, precision: 5, guard: 5, vitality: 5, stamina: 5, charm: 5, arcana: 5 }, story, ...change,
});
const flags = (...pairs: [string, string | boolean][]) => pairs.reduce((s, [k, v]) => setFlag(s, k, v), newStory());

describe('Fabian’s song (#312)', () => {
  it('sings a verse for every stanza, names filled in, each line one subtitle', () => {
    const lines = composeSong(hero());
    expect(lines).toHaveLength(ACT1_SONG.length * 2);
    for (const l of lines) {
      expect(l).not.toMatch(/\{\w+\}/);
      expect(l.length).toBeLessThan(140);
    }
    expect(lines.join(' ')).toContain('Mat');
    expect(songScene(hero()).shots.every((s) => s.lines.length === 2)).toBe(true);
  });

  it('every verse in every pool reads as one subtitle line, whatever the name', () => {
    for (const pool of ACT1_SONG) for (const v of pool) for (const l of v.lines) {
      expect(l.replaceAll('{name}', 'Bartholomew the Long').replaceAll('{champion}', 'Quintus the First Blade').length).toBeLessThan(140);
    }
  });

  it('changes with at least four of the hero’s deeds: weapon, the thumb, Corvin, Mirra, Hask, Fame', () => {
    const base = composeSong(hero());
    const differs = (c: SavedCharacter) => composeSong(c).filter((l, i) => l !== base[i]).length > 0;
    const deeds = [
      hero(newStory(), { look: { ...DEFAULT_LOOK, weapon: 'hammer4' } }),
      hero(flags(['spared.legend-champion', true])),
      hero(flags(['finished.silver-champion', true])),
      hero(flags(['corvin.contract', 'sold'])),
      hero(flags(['mirra.fire', 'informed'])),
      hero(flags([techniqueFlag('feint_step'), true])),
      hero(changeReputation(newStory(), { fame: 40 })),
      hero(flags(['prologue.start', 'dream'])),
    ];
    expect(deeds.filter(differs).length).toBeGreaterThanOrEqual(4);
    expect(deeds.every(differs)).toBe(true);
  });

  it('reads the deeds from the save', () => {
    const c = songContext(hero(flags(['spared.legend-champion', true], ['corvin.contract', 'mocked'])));
    expect(c).toMatchObject({ spared: ['Quintus the First Blade'], finished: [], corvin: 'mocked', weapon: 'sword', feintStep: false });
    expect(composeSong(hero(flags(['spared.legend-champion', true]))).join(' ')).toContain('trains the brigade');
  });
});
