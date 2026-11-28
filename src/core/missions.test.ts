import { describe, expect, it } from 'vitest';
import { dialogueProblems } from './dialogue';
import { newLudus } from './ludus';
import type { LudusState } from './ludus';
import {
  availableMissions, missionCard, missionChance, missionNeeds, missionReport, returnMissions, sendMission, wardStrength, wardsAway,
} from './missions';
import { deserializeSave, serializeSave } from './save';
import type { SavedCharacter } from './save';
import { newStory, setFlag } from './story';
import { settleSchool } from './wardFights';
import { storyWard } from './wards';
import type { Ward } from './wards';
import { MISSIONS, findMission } from '../data/missions';
import { findStoryRecruit } from '../data/recruits';
import { DEFAULT_LOOK } from '../rig/PaperRig';

const ward = (id: string, change: Partial<Ward> = {}): Ward => ({ ...storyWard(findStoryRecruit(id)!), ...change });
const ludus = (maptable = 1): LudusState => ({ ...newLudus(0), lastDay: 10, rooms: { ...newLudus(0).rooms, maptable, barracks: 3 } });
const hero = (change: Partial<SavedCharacter> = {}): SavedCharacter => ({
  name: 'Blank', level: 12, experience: 0, gold: 100, inventory: [], look: DEFAULT_LOOK,
  attributes: { might: 8, agility: 8, precision: 8, guard: 8, vitality: 8, stamina: 8, charm: 8, arcana: 2 },
  leagueWins: ['silver-champion'], story: { ...newStory(), day: 10 },
  ludus: ludus(), wards: [ward('stub'), ward('bale'), ward('sorrel')], ...change,
});
const scout = findMission('scout-rival')!;
const boar = findMission('hunt-boar')!;

describe('the Map Table (#305)', () => {
  it('has the eight missions of act 1, each with a card that reads', () => {
    expect(MISSIONS).toHaveLength(8);
    expect(new Set(MISSIONS.map((m) => m.id)).size).toBe(8);
    expect(new Set(MISSIONS.map((m) => m.kind))).toEqual(new Set(['scout', 'hunt', 'contract', 'recruit', 'smuggle', 'sabotage', 'rescue', 'trail']));
    for (const m of MISSIONS) {
      expect(m.wards[0]).toBeLessThanOrEqual(m.wards[1]);
      for (const success of [true, false]) expect(dialogueProblems(missionCard(m, success)), m.id).toEqual([]);
    }
  });

  it('the chance is a pure function of who goes: skill, level, numbers, traits; wounds and fatigue hurt', () => {
    const stub = ward('stub');
    expect(missionChance(scout, [stub])).toBe(missionChance(scout, [stub]));
    expect(missionChance(scout, [])).toBe(0);
    // the sharp-eyed Stub scouts better than his numbers alone
    expect(missionChance(scout, [stub])).toBe(Math.max(5, Math.min(95, Math.round(50 + (wardStrength(stub, scout) - scout.difficulty) * 4 + 15))));
    expect(missionChance(boar, [ward('bale'), stub])).toBeGreaterThan(missionChance(boar, [ward('bale')]));
    expect(missionChance(boar, [ward('bale', { wounds: [{ kind: 'heavy', days: 5 }], fatigue: 60 })])).toBeLessThan(missionChance(boar, [ward('bale')]));
    const weak = ward('stub', { level: 1, attributes: { ...stub.attributes, might: 0, agility: 0 } });
    expect(missionChance(boar, [weak])).toBe(5);
    const great = ward('bale', { level: 30, attributes: { ...ward('bale').attributes, might: 40, agility: 40 } });
    expect(missionChance(boar, [great])).toBe(95);
  });

  it('offers what the story allows: smuggling while Mirra is free, sabotage after Corvin, the trail after the hood', () => {
    const ids = (c: SavedCharacter) => availableMissions(c).map((m) => m.id);
    expect(ids(hero())).toEqual(expect.arrayContaining(['scout-rival', 'hunt-boar', 'smuggle-fire']));
    expect(ids(hero())).not.toContain('sabotage-lach');
    expect(ids(hero())).not.toContain('grey-hand-trail');
    expect(missionNeeds(hero(), findMission('grey-hand-trail')!).length).toBe(1);
    const story = setFlag(setFlag(setFlag(newStory(), 'corvin.contract', 'refused'), 'rumour.grey-hood'), 'mirra.jailed');
    expect(ids(hero({ story }))).toEqual(expect.arrayContaining(['sabotage-lach', 'grey-hand-trail']));
    expect(ids(hero({ story }))).not.toContain('smuggle-fire');
  });

  it('sends wards within the table’s slots, each ward once', () => {
    const sent = sendMission(hero(), 'hunt-boar', ['bale'], 7);
    if (!sent.ok) throw new Error(sent.reason);
    expect(sent.character.missions).toEqual([{ mission: 'hunt-boar', wards: ['bale'], returns: 12, chance: sent.chance, seed: 7 }]);
    expect(wardsAway(sent.character).has('bale')).toBe(true);
    expect(sendMission(sent.character, 'scout-rival', ['stub'], 1)).toEqual({ ok: false, reason: 'table' });
    const two = { ...sent.character, ludus: ludus(2) };
    expect(sendMission(two, 'scout-rival', ['bale'], 1)).toEqual({ ok: false, reason: 'busy' });
    expect(sendMission(two, 'hunt-boar', ['stub'], 1)).toEqual({ ok: false, reason: 'unavailable' });
    expect(sendMission(two, 'scout-rival', ['stub', 'sorrel'], 1)).toEqual({ ok: false, reason: 'wards' });
    expect(sendMission(two, 'scout-rival', ['nobody'], 1)).toEqual({ ok: false, reason: 'wards' });
    expect(sendMission(hero({ leagueWins: [], ludus: undefined }), 'scout-rival', ['stub'], 1)).toEqual({ ok: false, reason: 'closed' });
    expect(sendMission(hero(), 'nope', ['stub'], 1)).toEqual({ ok: false, reason: 'unknown' });
  });

  it('wards away do not fight in the school’s days', () => {
    const sent = sendMission(hero({ wards: [ward('bale')] }), 'hunt-boar', ['bale'], 7);
    if (!sent.ok) throw new Error();
    const { days } = settleSchool({ ...sent.character, story: { ...newStory(), day: 13 } }, 1);
    // out on days 11; back on day 12 (the hunt takes two days), fighting again from then
    expect(days.map((d) => d.bouts.length)).toEqual([0, 1, days[2].bouts.length]);
  });

  it('comes back on its day: the roll against the chance, rewards or costs, wounds, a card', () => {
    const sent = sendMission(hero(), 'hunt-boar', ['bale'], 7);
    if (!sent.ok) throw new Error();
    expect(returnMissions(sent.character).returned).toEqual([]);
    const sure = { ...sent.character, missions: [{ ...sent.character.missions![0], chance: 100 }], story: { ...newStory(), day: 12 } };
    const won = returnMissions(sure);
    expect(won.returned[0]).toMatchObject({ mission: 'hunt-boar', success: true });
    expect(won.character.gold).toBe(145);
    expect(won.character.missions).toEqual([]);
    const bale = won.character.wards!.find((w) => w.id === 'bale')!;
    expect(bale.fatigue).toBe(20);
    expect(won.returned[0].card.nodes[0].lines).toEqual(boar.card.success);
    const lost = returnMissions({ ...sure, missions: [{ ...sure.missions[0], chance: 0 }] });
    expect(lost.returned[0].success).toBe(false);
    expect(lost.character.gold).toBe(100);
    expect(missionReport(won.returned)).toMatch(/^The Marsh Boar: done/);
    expect(missionReport([])).toBeUndefined();
  });

  it('brings a recruit to the list, adds Vesk’s debt on a failed rescue, and the story’s trail only once', () => {
    const go = (id: string, chance: number, wards: string[], story = newStory()) => {
      const sent = sendMission(hero({ ludus: ludus(3), story: { ...story, day: 10 } }), id, wards, 3);
      if (!sent.ok) throw new Error(sent.reason);
      return returnMissions({ ...sent.character, missions: sent.character.missions!.map((m) => ({ ...m, chance })), story: { ...story, day: 20 } });
    };
    const drive = go('recruit-drive', 100, ['sorrel']);
    expect(drive.returned[0].recruit).toBeTruthy();
    expect(drive.character.spared!.map((w) => w.name)).toEqual([drive.returned[0].recruit]);
    const rescue = go('rescue-captive', 0, ['bale', 'stub']);
    expect(rescue.character.ludus!.debt).toBe(newLudus(0).debt + 50);
    const trail = go('grey-hand-trail', 100, ['stub'], setFlag(newStory(), 'rumour.grey-hood'));
    expect(trail.character.story!.flags['greyhand.trail']).toBe(1);
    expect(availableMissions(trail.character).map((m) => m.id)).not.toContain('grey-hand-trail');
  });

  it('is kept in the save', () => {
    const sent = sendMission(hero(), 'scout-rival', ['stub'], 99);
    if (!sent.ok) throw new Error();
    const back = deserializeSave(serializeSave(sent.character));
    expect(back.ok && back.character.missions).toEqual(sent.character.missions);
  });
});
