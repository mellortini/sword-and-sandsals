import { describe, expect, it } from 'vitest';
import { bookEntries, bookOpens, isDuelBookState, playerBookValue } from './duelBook';
import { newLudus } from './ludus';
import { deserializeSave, serializeSave } from './save';
import type { SavedCharacter } from './save';
import { newStory } from './story';
import {
  FIGHT_FATIGUE, ORDER_PROFILE, WARD_RANKS, autoWardBout, naturalOrder, readyToFight, schoolReport, setIronman,
  settleSchool, settleWardBout, startWardBout, wardFighter, wardOpponent, wardPurse, wardRank, wardYields,
} from './wardFights';
import type { WardBout } from './wardFights';
import { generateRecruit, storyWard } from './wards';
import type { Ward } from './wards';
import { findStoryRecruit } from '../data/recruits';
import { DEFAULT_LOOK } from '../rig/PaperRig';

const ward = (id = 'stub', change: Partial<Ward> = {}): Ward => ({ ...storyWard(findStoryRecruit(id)!), ...change });
const hero = (change: Partial<SavedCharacter> = {}): SavedCharacter => ({
  name: 'Blank', level: 12, experience: 0, gold: 500, inventory: [], look: DEFAULT_LOOK,
  attributes: { might: 5, agility: 5, precision: 5, guard: 5, vitality: 5, stamina: 5, charm: 5, arcana: 5 },
  leagueWins: ['silver-champion'], story: { ...newStory(), day: 10 },
  ludus: { ...newLudus(10), lastDay: 10 }, wards: [ward('stub'), ward('bale')], ...change,
});
const bout = (change: Partial<WardBout> = {}): WardBout =>
  ({ ward: 'stub', name: 'Stub', opponent: 'Crixus', won: true, yielded: false, healthShare: 0.8, purse: 30, ...change });

describe('wards’ bouts (#303)', () => {
  it('fight in their gear against a league fighter of their level', () => {
    const w = ward('bale');
    const setup = wardFighter(w);
    expect(setup.equipment?.weapon).toBe(`hammer${w.tier}`);
    expect(setup.equipment?.armor).toBe(w.look.armor);
    const foe = wardOpponent(42, w);
    expect(wardOpponent(42, w)).toEqual(foe);
    expect(Math.abs(foe.ward.level - w.level)).toBeLessThanOrEqual(1);
    expect(startWardBout(42, w, foe).fighters.player.name).toBe('Bale');
  });

  it('an auto bout plays to the end the same way for the same seed', () => {
    const a = autoWardBout(7, ward('bale'));
    expect(autoWardBout(7, ward('bale'))).toEqual(a);
    expect(a.won ? a.purse : 0).toBe(a.won ? wardPurse(ward('bale').level) : 0);
    const wins = Array.from({ length: 60 }, (_, i) => autoWardBout(i * 101 + 3, ward('bale')).won).filter(Boolean).length;
    expect(wins).toBeGreaterThan(10);
    expect(wins).toBeLessThan(55);
  });

  it('the order sets the AI; Yield gives the bout up, a coward yields when it hurts', () => {
    expect(ORDER_PROFILE).toEqual({ press: 'aggressor', hold: 'defender' });
    const w = ward('stub');
    const state = startWardBout(1, w, wardOpponent(1, w));
    expect(wardYields(state, w, 'yield')).toBe(true);
    expect(wardYields(state, w, 'press')).toBe(false);
    const hurt = { ...state, fighters: { ...state.fighters, player: { ...state.fighters.player, health: 2 } } };
    expect(wardYields(hurt, w, 'press')).toBe(false);
    expect(wardYields(hurt, { ...w, traits: ['coward'] }, 'press')).toBe(true);
    const coward = Array.from({ length: 20 }, (_, i) => autoWardBout(i + 1, { ...w, traits: ['coward'] }));
    expect(coward.some((b) => b.yielded)).toBe(true);
    expect(coward.every((b) => !b.yielded || (!b.won && b.purse === 0))).toBe(true);
    // a big, tough fighter holds; a quick one presses
    expect(naturalOrder(ward('bale'))).toBe('hold');
    expect(naturalOrder({ ...w, attributes: { ...w.attributes, agility: 30 } })).toBe('press');
  });

  it('after a bout: the purse waits for Ledger Day, a first win at a rank is the school’s entry', () => {
    const { character, outcome } = settleWardBout(hero(), bout(), 0.9);
    expect(character.ludus!.weekWinnings).toBe(30);
    expect(outcome.entry).toBe(`Stub wins in ${WARD_RANKS[wardRank(ward().level)]}`);
    const entries = bookEntries(character);
    expect(entries.find((e) => e.by === 'school')).toMatchObject({ value: 1, witness: 'Magpie' });
    // the school's entries do not open the Masters' gates
    expect(playerBookValue(entries)).toBe(playerBookValue(bookEntries(hero())));
    expect(bookOpens(character, 'trial.old-hask')).toBe(false);
    // the same rank signs once
    expect(settleWardBout(character, bout(), 0.9).outcome.entry).toBeUndefined();
    expect(isDuelBookState(character.duelBook)).toBe(true);
  });

  it('a yield leaves no wound; a fall may wound; only Ironman kills', () => {
    const yielded = settleWardBout(hero(), bout({ won: false, yielded: true, healthShare: 0.2, purse: 0 }), 0.0001);
    expect(yielded.outcome.wound).toBeUndefined();
    expect(yielded.character.wards!.find((w) => w.id === 'stub')!.wounds).toEqual([]);
    const fell = bout({ won: false, healthShare: 0, purse: 0 });
    const safe = settleWardBout(hero(), fell, 0.999);
    expect(safe.outcome.died).toBeUndefined();
    expect(safe.character.wards!.map((w) => w.id)).toContain('stub');
    const iron = setIronman(hero(), true);
    expect(iron.ludus!.ironman).toBe(true);
    const dead = settleWardBout(iron, fell, 0.999);
    expect(dead.outcome.died).toBe(true);
    expect(dead.character.wards!.map((w) => w.id)).toEqual(['bale']);
    // the chapel at level 3 halves the chance: a roll that kills at level 1 spares at level 3
    const chapel = { ...iron, ludus: { ...iron.ludus!, rooms: { ...iron.ludus!.rooms, chapel: 3 } } };
    expect(settleWardBout(chapel, fell, 0.92).outcome.died).toBeUndefined();
    expect(settleWardBout(iron, fell, 0.92).outcome.died).toBe(true);
    expect(setIronman(iron, false).ludus!.ironman).toBeUndefined();
  });

  it('settles every school day: rested wards fight, tired ones rest, Ledger Day pays the purses', () => {
    const tired = ward('bale', { fatigue: FIGHT_FATIGUE + 5 });
    expect(readyToFight(tired)).toBe(false);
    expect(readyToFight(ward('stub', { wounds: [{ kind: 'heavy', days: 5 }] }))).toBe(false);
    const c = hero({ wards: [ward('stub'), tired], story: { ...newStory(), day: 17 } });
    const { character, days } = settleSchool(c, 9);
    expect(days.map((d) => d.day)).toEqual([11, 12, 13, 14, 15, 16, 17]);
    expect(days[0].bouts.map((b) => b.ward)).toEqual(['stub']);
    expect(days.find((d) => d.ledger)?.day).toBe(17);
    expect(character.ludus!.lastDay).toBe(17);
    expect(character.ludus!.weekWinnings).toBe(0);
    expect(character.story!.day).toBe(17);
    // settling again the same day does nothing
    expect(settleSchool(character, 9).days).toEqual([]);
    expect(schoolReport(days)).toMatch(/Stub/);
    expect(schoolReport([])).toBeUndefined();
    // a fresh ludus starts counting from today
    expect(settleSchool(hero({ ludus: newLudus(10) }), 1).days).toEqual([]);
  });

  it('is kept in the save', () => {
    const c = settleSchool(setIronman(hero({ story: { ...newStory(), day: 14 } }), true), 3).character;
    const back = deserializeSave(serializeSave(c));
    expect(back.ok && back.character.ludus).toEqual(c.ludus);
    expect(back.ok && back.character.duelBook).toEqual(c.duelBook);
  });

  it('brings the school about a third of the hero’s income mid-game (docs/BALANS.md)', () => {
    // level 15: four wards of about that level, a hero winning five bouts a week
    const wards = Array.from({ length: 4 }, (_, i) => generateRecruit(i * 7 + 1, 'market', 15).ward);
    let c = hero({ level: 15, gold: 10000, wards, ludus: { ...newLudus(0), lastDay: 0, rooms: { ...newLudus(0).rooms, barracks: 2 } }, story: { ...newStory(), day: 0 } });
    c = { ...c, story: { ...c.story!, day: 28 } };
    const { days } = settleSchool(c, 77);
    const purses = days.flatMap((d) => d.bouts).reduce((s, b) => s + b.purse, 0) / 4;
    expect(purses).toBeGreaterThan(150);
    expect(purses).toBeLessThan(600);
  });
});
