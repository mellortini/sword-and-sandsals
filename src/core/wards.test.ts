import { describe, expect, it } from 'vitest';
import { createCombat } from './combat';
import { newLudus } from './ludus';
import type { LudusState } from './ludus';
import { deserializeSave, serializeSave } from './save';
import type { SavedCharacter } from './save';
import { newStory, setFlag } from './story';
import {
  LASTING, WOUND_DAYS, afterWardBout, boardUnits, generateRecruit, isWard, leaving, marketOffers, recruit, showmenGold,
  storyWard, wardCapacity, wardSetup, wardWeek, wardsOf, yieldsBelow,
} from './wards';
import type { Ward } from './wards';
import { STORY_RECRUITS, findStoryRecruit } from '../data/recruits';
import { TRAITS } from '../data/traits';
import { DEFAULT_LOOK } from '../rig/PaperRig';

const hero = (change: Partial<SavedCharacter> = {}): SavedCharacter => ({
  name: 'Blank', level: 12, experience: 0, gold: 2000, inventory: [], look: DEFAULT_LOOK,
  attributes: { might: 5, agility: 5, precision: 5, guard: 5, vitality: 5, stamina: 5, charm: 5, arcana: 5 },
  leagueWins: ['silver-champion'], story: newStory(), ...change,
});
const total = (a: object) => (Object.values(a) as number[]).reduce((s, v) => s + v, 0);
const sum = (w: Ward) => total(w.attributes);

describe('wards (#301)', () => {
  it('has at least ten traits', () => {
    expect(TRAITS.length).toBeGreaterThanOrEqual(10);
  });

  it('grows a recruit from a seed: the same seed, the same fighter', () => {
    const a = generateRecruit(1234, 'market', 10);
    expect(generateRecruit(1234, 'market', 10)).toEqual(a);
    expect(generateRecruit(1235, 'market', 10)).not.toEqual(a);
    const { ward, price } = a;
    expect(ward.name).toMatch(/\S+ \S+/);
    expect(ward.look.weapon).toBe(`${ward.family}${ward.tier}`);
    expect(ward.traits.length).toBeGreaterThanOrEqual(1);
    expect(ward.traits).not.toContain('grudge');
    expect(price).toBe(20 * ward.level);
    expect(isWard(ward)).toBe(true);
    // looks differ across seeds
    const faces = new Set(Array.from({ length: 30 }, (_, i) => generateRecruit(i * 977 + 1, 'market', 5).ward.look.face));
    expect(faces.size).toBeGreaterThan(4);
  });

  it('mercenaries are stronger and dearer than the market; a spared foe holds a grudge', () => {
    const avg = (source: 'market' | 'tavern') => {
      const list = Array.from({ length: 40 }, (_, i) => generateRecruit(i * 31 + 7, source, 12));
      return { points: list.reduce((s, o) => s + sum(o.ward), 0) / list.length, price: list[0].price };
    };
    expect(avg('tavern').points).toBeGreaterThan(avg('market').points);
    expect(avg('tavern').price).toBeGreaterThan(avg('market').price);
    const spared = generateRecruit(99, 'spared', 12, 'Varro the Gilded').ward;
    expect(spared.traits[0]).toBe('grudge');
    expect(spared.grudge).toBe('Varro the Gilded');
  });

  it('story recruits join by the dialogue flag, with its loyalty', () => {
    let story = setFlag(newStory(), 'ward.stub');
    story = setFlag(story, 'loyalty.stub', 10);
    const wards = wardsOf(hero({ story }));
    expect(wards.map((w) => w.id)).toEqual(['stub']);
    expect(wards[0].loyalty).toBe(findStoryRecruit('stub')!.loyalty + 10);
    expect(storyWard(findStoryRecruit('bale')!)).toEqual(storyWard(findStoryRecruit('bale')!));
    for (const r of STORY_RECRUITS) expect(isWard(storyWard(r)), r.id).toBe(true);
    expect(storyWard(findStoryRecruit('gruby')!).traits).toContain('glutton');
  });

  it('recruits into the ludus while the barracks have room and the gold is there', () => {
    const offer = generateRecruit(5, 'market', 12);
    const done = recruit(hero(), offer);
    if (!done.ok) throw new Error(done.reason);
    expect(done.character.gold).toBe(2000 - offer.price);
    expect(wardsOf(done.character).map((w) => w.id)).toEqual([offer.ward.id]);
    expect(recruit(done.character, offer)).toEqual({ ok: false, reason: 'already' });
    expect(wardCapacity(newLudus(0))).toBe(2);
    const second = recruit(done.character, generateRecruit(6, 'market', 12));
    if (!second.ok) throw new Error();
    expect(recruit(second.character, generateRecruit(7, 'market', 12))).toEqual({ ok: false, reason: 'full' });
    expect(recruit(hero({ gold: 0 }), offer)).toEqual({ ok: false, reason: 'gold' });
    expect(recruit(hero({ leagueWins: [] }), offer)).toEqual({ ok: false, reason: 'closed' });
  });

  it('offers three recruits at the market a day, and Gruby now and then until he joins', () => {
    const c = hero();
    expect(marketOffers(c, 1)).toEqual(marketOffers(c, 1));
    const days = Array.from({ length: 400 }, (_, d) => marketOffers(hero({ story: { ...newStory(), day: d + 1 } }), 1));
    expect(days.every((o) => o.length === 3 || o.length === 4)).toBe(true);
    const gruby = days.filter((o) => o.some((x) => x.ward.id === 'gruby')).length;
    expect(gruby).toBeGreaterThan(0);
    expect(gruby).toBeLessThan(40);
    const joined = hero({ story: setFlag(newStory(), 'ward.gruby') });
    expect(Array.from({ length: 200 }, (_, d) => marketOffers({ ...joined, story: { ...joined.story!, day: d + 1 } }, 1))
      .some((o) => o.some((x) => x.ward.id === 'gruby'))).toBe(false);
  });

  it('fights as a combat setup: wounds and fatigue cost health, a northerner shrugs off rain', () => {
    const ward: Ward = { ...storyWard(findStoryRecruit('bale')!), fatigue: 40, wounds: [{ kind: 'heavy', days: 5 }] };
    const setup = wardSetup(ward, 200);
    expect(setup.health).toBe(Math.round(200 * (1 - (25 + 10) / 100)));
    expect(setup.statusResistances?.soaked).toBe(60);
    const state = createCombat(1, setup, {});
    expect(state.fighters.player.name).toBe('Bale');
    expect(yieldsBelow(ward)).toBe(0);
    expect(yieldsBelow({ ...ward, traits: ['coward'] })).toBe(0.25);
  });

  it('after a bout: morale and fatigue move, low health risks a wound', () => {
    const ward = storyWard(findStoryRecruit('stub')!);
    const won = afterWardBout(ward, true, 0.9, 0.5);
    expect(won.morale).toBe(ward.morale + 8);
    expect(won.fatigue).toBe(25);
    expect(won.wounds).toEqual([]);
    const lost = afterWardBout(ward, false, 0, 0.01);
    expect(lost.morale).toBe(ward.morale - 10);
    expect(lost.wounds.length).toBe(1);
    expect(afterWardBout(ward, false, 0, 0.001).wounds[0]).toEqual({ kind: 'lasting', days: LASTING });
    expect(afterWardBout(ward, false, 0, 0.5).wounds[0]).toEqual({ kind: 'light', days: WOUND_DAYS.light });
    const crowd = { ...ward, traits: ['crowd-hungry' as const] };
    expect(afterWardBout(crowd, true, 1, 0.9).morale).toBe(ward.morale + 18);
  });

  it('a week in the ludus teaches, cheers, rests, mends and moves loyalty', () => {
    const ludus: LudusState = { ...newLudus(0), rooms: { ...newLudus(0).rooms, training: 3, kitchen: 2, infirmary: 1 } };
    const ward: Ward = {
      ...storyWard(findStoryRecruit('stub')!), experience: 110, morale: 70, fatigue: 50,
      wounds: [{ kind: 'light', days: 3 }, { kind: 'heavy', days: 20 }, { kind: 'lasting', days: LASTING }],
    };
    const week = wardWeek(ward, ludus);
    expect(week.level).toBe(ward.level + 1);
    expect(sum(week)).toBeGreaterThan(sum(ward));
    expect(week.morale).toBe(75);
    expect(week.fatigue).toBe(10);
    expect(week.wounds).toEqual([{ kind: 'heavy', days: 6 }, { kind: 'lasting', days: LASTING }]);
    expect(week.loyalty).toBe(ward.loyalty + 2 + 2);
    const greedy = wardWeek({ ...ward, traits: ['greedy'], morale: 10 }, newLudus(0));
    expect(greedy.loyalty).toBe(ward.loyalty - 5 - 3);
  });

  it('counts board, showmen and those who leave', () => {
    const a = storyWard(findStoryRecruit('gruby')!);
    const b = storyWard(findStoryRecruit('sorrel')!);
    expect(boardUnits([a, b])).toBe(3);
    expect(showmenGold([a, b])).toBe(5);
    expect(leaving([a, { ...b, loyalty: 5 }]).map((w) => w.id)).toEqual(['sorrel']);
  });

  it('is kept in the save and checked when loaded', () => {
    const c = hero({ wards: [generateRecruit(3, 'tavern', 9).ward] });
    const back = deserializeSave(serializeSave(c));
    expect(back.ok && back.character.wards).toEqual(c.wards);
    expect(isWard({ ...c.wards![0], loyalty: 101 })).toBe(false);
    expect(isWard({ ...c.wards![0], traits: ['nope'] })).toBe(false);
  });
});
