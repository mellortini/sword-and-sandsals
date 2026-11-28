import { describe, expect, it } from 'vitest';
import { createCombat } from './combat';
import { newLudus } from './ludus';
import { deserializeSave, serializeSave } from './save';
import type { SavedCharacter } from './save';
import { newStory } from './story';
import {
  championBout, championWard, crowdThumb, decideThumb, joinChance, joinDifficulty, mercyChance, recruitSpared,
} from './thumb';
import { isWard, wardsOf } from './wards';
import { DEFAULT_LOOK } from '../rig/PaperRig';

const hero = (change: Partial<SavedCharacter> = {}): SavedCharacter => ({
  name: 'Blank', level: 12, experience: 0, gold: 300, inventory: [], look: DEFAULT_LOOK,
  attributes: { might: 8, agility: 8, precision: 8, guard: 8, vitality: 8, stamina: 8, charm: 8, arcana: 2 },
  leagueWins: ['bronze-champion', 'silver-champion'], story: newStory(), ...change,
});
const state = createCombat(5, { position: 4 }, { position: 6, name: 'Livia of the Floodgate' });
const won = { ...state, winner: 'player' as const };
const fight = { id: 'f-1', seed: 5, state: won, events: [] };

describe('the crowd’s thumb (#304)', () => {
  it('knows the champions', () => {
    expect(championBout('silver-champion')?.league).toBe('silver');
    expect(championBout('silver-bell')).toBeUndefined();
    expect(championBout(undefined)).toBeUndefined();
  });

  it('the crowd wants mercy more with Fame and favour', () => {
    expect(mercyChance(0, 50)).toBe(50);
    expect(mercyChance(60, 80)).toBe(90);
    expect(mercyChance(-100, 0)).toBe(10);
    expect(crowdThumb(0, 50, 0.49)).toBe('up');
    expect(crowdThumb(0, 50, 0.51)).toBe('down');
  });

  it('a Charm check decides who joins, easier with the crowd’s mercy, harder for a greater champion', () => {
    const silver = championBout('silver-champion')!.bout;
    const legend = championBout('legend-champion')!.bout;
    expect(joinDifficulty(legend)).toBeGreaterThan(joinDifficulty(silver));
    expect(joinChance(hero(), silver, 'up')).toBeGreaterThan(joinChance(hero(), silver, 'down'));
    expect(joinChance(hero(), legend, 'down')).toBeLessThan(joinChance(hero(), silver, 'down'));
  });

  it('a spared champion who joins waits on the list of recruits, then joins the ludus for free', () => {
    const decided = decideThumb(hero(), 'silver-champion', 'spare', 'up', 0, fight)!;
    expect(decided.result).toBe('joins');
    const listed = decided.character.spared!;
    expect(listed.map((w) => w.name)).toEqual(['Livia of the Floodgate']);
    expect(listed[0]).toMatchObject({ source: 'spared', level: 10, family: 'spear' });
    expect(isWard(listed[0])).toBe(true);
    expect(decided.character.story!.flags['spared.silver-champion']).toBe(true);
    expect(decided.character.story!.reputation.fame).toBe(3);
    // in the ludus: free, and off the list
    const done = recruitSpared(decided.character, listed[0].id);
    if (!done.ok) throw new Error(done.reason);
    expect(done.character.gold).toBe(300);
    expect(wardsOf(done.character).map((w) => w.id)).toEqual([listed[0].id]);
    expect(done.character.spared).toEqual([]);
    // no ludus yet: the champion keeps waiting
    expect(recruitSpared({ ...decided.character, leagueWins: ['bronze-champion'] }, listed[0].id)).toEqual({ ok: false, reason: 'closed' });
    expect(recruitSpared(decided.character, 'nobody')).toEqual({ ok: false, reason: 'missing' });
  });

  it('a spared champion who refuses comes back as the nemesis', () => {
    const decided = decideThumb(hero(), 'silver-champion', 'spare', 'down', 0.99, fight)!;
    expect(decided.result).toBe('nemesis');
    expect(decided.character.nemesis).toMatchObject({ id: 'champion-silver-champion', name: 'Livia of the Floodgate', league: 'silver', level: 10 });
    expect(decided.character.spared).toBeUndefined();
    // against the crowd: Fame lost, Order for the mercy
    expect(decided.character.story!.reputation).toMatchObject({ fame: -5, order: 2 });
  });

  it('finishing follows the story: Quintus costs Order and wins Fame', () => {
    const quintus = decideThumb(hero(), 'legend-champion', 'finish', 'down', 0, fight)!;
    expect(quintus.result).toBe('finished');
    expect(quintus.character.story!.reputation).toMatchObject({ fame: 13, order: -10 });
    expect(quintus.character.story!.flags['finished.legend-champion']).toBe(true);
    expect(decideThumb(hero(), 'silver-bell', 'finish', 'down', 0, fight)).toBeUndefined();
  });

  it('Quintus spared is the story’s recruit', () => {
    const ward = championWard(championBout('legend-champion')!.bout);
    expect(ward).toMatchObject({ id: 'quintus', name: 'Quintus the First Blade', source: 'spared' });
  });

  it('the list is kept in the save', () => {
    const c = decideThumb(hero({ ludus: newLudus(0) }), 'gold-champion', 'spare', 'up', 0, fight)!.character;
    const back = deserializeSave(serializeSave(c));
    expect(back.ok && back.character.spared).toEqual(c.spared);
  });
});
