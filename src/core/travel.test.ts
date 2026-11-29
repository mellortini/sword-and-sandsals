import { describe, expect, it } from 'vitest';
import { FARE_PER_DAY, fare, placeOpen, roadDays, travel, travelRefusal, whereabouts } from './travel';
import type { SavedCharacter } from './save';
import { newStory, storyOf } from './story';
import { KINGDOM, findPlace } from '../data/kingdom';
import { PULPPORT_LEGEND } from '../data/leagues';
import { DEFAULT_LOOK } from '../rig/PaperRig';

const hero = (change: Partial<SavedCharacter> = {}): SavedCharacter => ({
  name: 'Blank', level: 20, experience: 0, gold: 200, inventory: [], look: DEFAULT_LOOK,
  attributes: { might: 8, agility: 8, precision: 8, guard: 8, vitality: 8, stamina: 8, charm: 5, arcana: 2 },
  story: { ...newStory(), act: 1, day: 10 }, ...change,
});
const legend = { leagueWins: [PULPPORT_LEGEND.at(-1)!.id] };

describe('the kingdom map and Bartek’s cart (#68)', () => {
  it('has the five places on the picture, the career starting in Brackwater', () => {
    expect(KINGDOM.map((p) => p.id).sort()).toEqual(['aurelon', 'brackwater', 'kamionka', 'kragmoor', 'red-sands']);
    for (const p of KINGDOM) for (const v of p.at) expect(v).toBeGreaterThan(0.05), expect(v).toBeLessThan(0.95);
    expect(whereabouts(hero())).toBe('brackwater');
  });

  it('opens Kragmoor after Brackwater’s Legend champion, the rest with their acts; locked places say why', () => {
    const open = (c: SavedCharacter) => KINGDOM.filter((p) => placeOpen(c, p)).map((p) => p.id);
    expect(open(hero())).toEqual(['brackwater']);
    expect(open(hero(legend))).toEqual(['brackwater', 'kragmoor']);
    expect(open(hero({ story: { ...newStory(), act: 3 } }))).toEqual(['brackwater', 'kragmoor', 'red-sands']);
    expect(open(hero({ story: { ...newStory(), act: 4 } })).length).toBe(5);
    for (const p of KINGDOM.filter((q) => q.id !== 'brackwater')) expect(p.locked.length).toBeGreaterThan(10);
    expect(travelRefusal(hero(), 'kragmoor')).toBe('closed');
    expect(travelRefusal(hero(), 'brackwater')).toBe('here');
    expect(travelRefusal(hero({ ...legend, gold: 3 }), 'kragmoor')).toBe('gold');
  });

  it('a trip takes 2-3 days and gold, starts the new act, and the second trip on a road is cheaper', () => {
    const start = hero(legend);
    const days = roadDays('brackwater', 'kragmoor');
    expect([2, 3]).toContain(days);
    expect(fare(start, 'kragmoor')).toBe(days * FARE_PER_DAY);
    const there = travel(start, 'kragmoor');
    expect(whereabouts(there)).toBe('kragmoor');
    expect(there.gold).toBe(start.gold - days * FARE_PER_DAY);
    expect(storyOf(there).day).toBe(storyOf(start).day + days);
    expect(storyOf(there).act).toBe(findPlace('kragmoor')!.act);
    // the road home is the same road: half the fare
    expect(fare(there, 'brackwater')).toBe(Math.ceil(days * FARE_PER_DAY / 2));
    const back = travel(there, 'brackwater');
    expect(whereabouts(back)).toBe('brackwater');
    // going home never takes the act back
    expect(storyOf(back).act).toBe(2);
    expect(() => travel(back, 'brackwater')).toThrow(RangeError);
    expect(() => travel(hero(), 'kragmoor')).toThrow(RangeError);
  });

  it('every road takes two or three days', () => {
    for (const a of KINGDOM) for (const b of KINGDOM) if (a !== b) expect([2, 3]).toContain(roadDays(a.id, b.id));
  });
});
