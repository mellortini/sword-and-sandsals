import { describe, expect, it } from 'vitest';
import {
  BOARD_PER_WARD, INSTALMENT, LEDGER_DAYS, LUDUS_ROOMS, MISSED_PENALTY, STARTING_DEBT, UPKEEP_PER_LEVEL,
  isLudusState, ledgerDay, ludusOf, newLudus, roomValue, settleLudus, showIncome, upgradeCost, upgradeRoom, upkeep,
} from './ludus';
import type { LudusState } from './ludus';
import { deserializeSave, serializeSave } from './save';
import type { SavedCharacter } from './save';
import { newStory } from './story';
import { DEFAULT_LOOK } from '../rig/PaperRig';

const hero = (change: Partial<SavedCharacter> = {}): SavedCharacter => ({
  name: 'Blank', level: 10, experience: 0, gold: 500, inventory: [], look: DEFAULT_LOOK,
  attributes: { might: 5, agility: 5, precision: 5, guard: 5, vitality: 5, stamina: 5, charm: 5, arcana: 5 },
  leagueWins: ['quay-rookie', 'bronze-champion', 'silver-champion'], story: { ...newStory(), day: 20 }, ...change,
});
const quiet = { fame: 0, wards: 0 };

describe('Magpie’s ludus (#300)', () => {
  it('opens after the Silver champion, ruined: every room at level 1, the debt owed, Ledger Day in a week', () => {
    expect(ludusOf(hero({ leagueWins: ['bronze-champion'] }))).toBeUndefined();
    const ludus = ludusOf(hero())!;
    expect(LUDUS_ROOMS.every((r) => ludus.rooms[r] === 1)).toBe(true);
    expect(ludus).toMatchObject({ debt: STARTING_DEBT, missed: 0, nextLedger: 20 + LEDGER_DAYS });
    expect(roomValue(ludus, 'barracks')).toBe(2);
  });

  it('raises rooms for gold, three levels at most', () => {
    let c = hero({ gold: 2000 });
    const first = upgradeRoom(c, 'barracks');
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    c = first.character;
    expect(c.gold).toBe(1750);
    expect(roomValue(c.ludus!, 'barracks')).toBe(4);
    const second = upgradeRoom(c, 'barracks');
    if (!second.ok) throw new Error();
    expect(roomValue(second.character.ludus!, 'barracks')).toBe(6);
    expect(upgradeCost(second.character.ludus!, 'barracks')).toBeUndefined();
    expect(upgradeRoom(second.character, 'barracks')).toEqual({ ok: false, reason: 'max' });
    expect(upgradeRoom(hero({ gold: 10 }), 'chapel')).toEqual({ ok: false, reason: 'gold' });
    expect(upgradeRoom(hero({ leagueWins: [] }), 'chapel')).toEqual({ ok: false, reason: 'closed' });
  });

  it('Ledger Day: income minus board, upkeep and the instalment', () => {
    const ludus = newLudus(0);
    const { state, gold, report } = ledgerDay(ludus, 100, { fame: 20, wards: 2, wardWinnings: 50, otherIncome: 10 });
    expect(report.income).toEqual({ show: 15 + 20, wards: 50, other: 10 });
    expect(report.costs).toEqual({ board: 2 * BOARD_PER_WARD, upkeep: 7 * UPKEEP_PER_LEVEL, instalment: INSTALMENT });
    expect(gold).toBe(100 + 35 + 50 + 10 - 12 - 21 - 40);
    expect(report.net).toBe(gold - 100);
    expect(state).toMatchObject({ debt: STARTING_DEBT - INSTALMENT, missed: 0, nextLedger: LEDGER_DAYS * 2 });
    // Fame below zero brings nobody to the show, it does not take gold away
    expect(showIncome(ludus, -50)).toBe(15);
    expect(upkeep({ ...ludus, rooms: { ...ludus.rooms, chapel: 3 } })).toBe(9 * UPKEEP_PER_LEVEL);
  });

  it('a missed instalment goes back on the debt with a penalty; two in a row cost a room', () => {
    const built: LudusState = { ...newLudus(0), rooms: { ...newLudus(0).rooms, showArena: 3, kitchen: 2 } };
    const first = ledgerDay(built, 0, quiet);
    expect(first.report.instalmentPaid).toBe(false);
    // the show earned 60 and the rooms cost 30: not enough for the 40 owed, so nothing is paid and the 30 stay
    expect(first.gold).toBe(30);
    expect(first.state.debt).toBe(STARTING_DEBT + Math.ceil(INSTALMENT * MISSED_PENALTY));
    expect(first.state.missed).toBe(1);
    expect(first.report.seized).toBeUndefined();
    const second = ledgerDay(first.state, 0, quiet);
    expect(second.report.seized).toBe('showArena');
    expect(second.state.rooms.showArena).toBe(2);
    expect(second.state.missed).toBe(0);
    // paid again: the count starts over
    const paid = ledgerDay(first.state, 500, quiet);
    expect(paid.report.instalmentPaid).toBe(true);
    expect(paid.state.missed).toBe(0);
    // nothing above level 1 to take: only the penalty
    const bare = ledgerDay({ ...newLudus(0), missed: 1 }, 0, quiet);
    expect(bare.report.seized).toBeUndefined();
    expect(bare.state.rooms).toEqual(newLudus(0).rooms);
  });

  it('a paid-off debt asks no instalment', () => {
    const { state, report } = ledgerDay({ ...newLudus(0), debt: 0 }, 0, { fame: 30, wards: 0 });
    expect(report.instalmentPaid).toBe(true);
    expect(report.costs.instalment).toBe(0);
    expect(state.debt).toBe(0);
    expect(ledgerDay({ ...newLudus(0), debt: 15 }, 100, quiet).state.debt).toBe(0);
  });

  it('settles every Ledger Day that has come, in order', () => {
    const c = hero({ ludus: newLudus(0), story: { ...newStory(), day: 22 }, gold: 1000 });
    const { character, reports } = settleLudus(c, quiet);
    expect(reports.map((r) => r.day)).toEqual([7, 14, 21]);
    expect(character.ludus!.nextLedger).toBe(28);
    expect(character.ludus!.debt).toBe(STARTING_DEBT - 3 * INSTALMENT);
    expect(character.gold).toBe(1000 + 3 * (15 - 21 - 40));
    expect(settleLudus(hero({ leagueWins: [] }), quiet).reports).toEqual([]);
  });

  it('is kept in the save and checked when loaded', () => {
    const c = hero({ ludus: newLudus(3) });
    const back = deserializeSave(serializeSave(c));
    expect(back.ok && back.character.ludus).toEqual(newLudus(3));
    expect(isLudusState({ ...newLudus(0), rooms: { ...newLudus(0).rooms, chapel: 4 } })).toBe(false);
    expect(isLudusState({ ...newLudus(0), debt: -1 })).toBe(false);
    expect(isLudusState(null)).toBe(false);
  });
});
