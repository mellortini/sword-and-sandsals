import { describe, expect, it } from 'vitest';
import { SEFA_AFTER, maskDue, oasis, oasisDue, unmask } from './act3';
import { choose, dialogueProblems } from './dialogue';
import { roomFoe, startRun, enterRoom, nextRooms } from './dungeon';
import type { DungeonRun } from './dungeon';
import type { SavedCharacter } from './save';
import { flagOf, newStory, setFlag, storyOf } from './story';
import { masterDeadFlag, trialStatus, winTrial } from './trials';
import { wardsOf } from './wards';
import { DIALOGUES } from '../data/dialogues';
import { SEFA_OASIS, SORREL_SPY } from '../data/dialogues/act3';
import { findDungeon } from '../data/dungeons';
import { findMaster } from '../data/masters';
import { RED_SANDS_LADDER } from '../data/regions';
import { ACT3, SEFA_TRIAL_WON, THE_MASK, sceneAfter } from '../data/story';
import { DEFAULT_LOOK } from '../rig/PaperRig';

const hero = (change: Partial<SavedCharacter> = {}, flags: Record<string, string | boolean> = {}): SavedCharacter => {
  let story = { ...newStory(), act: 3, day: 90 };
  for (const [k, v] of Object.entries(flags)) story = setFlag(story, k, v);
  return {
    name: 'Blank', level: 44, experience: 0, gold: 300, inventory: [], look: DEFAULT_LOOK,
    attributes: { might: 24, agility: 18, precision: 18, guard: 16, vitality: 20, stamina: 18, charm: 10, arcana: 2 },
    story, ...change,
  };
};
const sefa = findMaster('sefa')!.rules;

describe('act 3 on the Red Sands (#314)', () => {
  it('plays a scene after Red Sands’ bouts up to its champion, each choice registered and sound', () => {
    const ladder = RED_SANDS_LADDER.map((b) => b.id);
    for (const scene of ACT3) {
      expect(ladder).toContain(scene.after);
      expect(sceneAfter(scene.after)).toBe(scene);
      if (scene.dialogue) expect(DIALOGUES[scene.dialogue]).toBeDefined();
    }
    expect(ACT3.at(-1)!.after).toBe(ladder.at(-1));
    expect(DIALOGUES[SEFA_TRIAL_WON.dialogue!]).toBe(SEFA_OASIS);
    for (const shot of [...ACT3, SEFA_TRIAL_WON, THE_MASK].flatMap((s) => s.shots)) expect(shot.image).toMatch(/^story\/act3_b\d\.jpg$/);
    for (const d of [SEFA_OASIS, SORREL_SPY]) expect(dialogueProblems(d)).toEqual([]);
  });

  it('opens Sefa’s oasis only in Red Sands, after the caravan town’s scene', () => {
    expect(oasis(hero())).toEqual({ kind: 'away' });
    const there = { 'travel.at': 'red-sands' };
    expect(oasis(hero({}, there))).toEqual({ kind: 'unknown' });
    expect(oasis(hero({ leagueWins: [SEFA_AFTER] }, there)).kind).toBe('trial');
  });

  it('D5 after Sefa’s trial: hold the oasis and she lives, or chase the Grey Hand for proof and she dies', () => {
    const won = hero({ story: winTrial(storyOf(hero()), sefa) });
    expect(oasisDue(hero())).toBe(false);
    expect(oasisDue(won)).toBe(true);
    const held = choose(won, SEFA_OASIS, 'smoke', 0, 0.5);
    expect(held.ok && flagOf(storyOf(held.character), 'sefa.alive')).toBe(true);
    expect(held.ok && oasisDue(held.character)).toBe(false);
    const chased = choose(won, SEFA_OASIS, 'smoke', 1, 0.5);
    expect(chased.ok && flagOf(storyOf(chased.character), 'greyhand.proof')).toBe(true);
    expect(chased.ok && flagOf(storyOf(chased.character), masterDeadFlag('sefa'))).toBe(true);
    // the technique stays learned
    expect(chased.ok && trialStatus(chased.character, storyOf(chased.character), sefa)).toBe('won');
  });

  it('D6: Sorrel turned into a double agent, thrown out, or handed to the guard; without her, the letters burn', () => {
    const withSorrel = hero({}, { 'ward.sorrel': true });
    const turned = choose(withSorrel, SORREL_SPY, 'letters', 0, 0);
    expect(turned.ok && flagOf(storyOf(turned.character), 'sorrel.side')).toBe('double');
    expect(turned.ok && wardsOf(turned.character).some((w) => w.id === 'sorrel')).toBe(true);
    const failed = choose(withSorrel, SORREL_SPY, 'letters', 0, 0.99);
    expect(failed.ok && failed.next).toBe('refused');
    for (const r of [failed, choose(withSorrel, SORREL_SPY, 'letters', 1, 0.5), choose(withSorrel, SORREL_SPY, 'letters', 2, 0.5)]) {
      expect(r.ok && wardsOf(r.character).some((w) => w.id === 'sorrel')).toBe(false);
    }
    expect(choose(hero(), SORREL_SPY, 'letters', 0, 0)).toMatchObject({ ok: false, reason: 'unavailable' });
    const gone = choose(hero(), SORREL_SPY, 'letters', 3, 0.5);
    expect(gone.ok && flagOf(storyOf(gone.character), 'sorrel.side')).toBe('gone');
  });

  it('puts the Grey Hand at the bottom of the Tombs Under the Dune, a boss of two phases; his mask unmasks Corvin once', () => {
    const def = findDungeon('dune-tombs')!;
    expect(def.boss).toBe('The Grey Hand');
    let run: DungeonRun = startRun(hero(), def.id, 5);
    while (nextRooms(run).length) run = enterRoom(run, nextRooms(run)[0].id);
    expect(roomFoe(run, run.at!)).toMatchObject({ name: 'The Grey Hand', boss: true });
    const masked = hero({}, { 'greyhand.mask': true });
    expect(maskDue(hero())).toBe(false);
    expect(maskDue(masked)).toBe(true);
    const off = unmask(masked);
    expect(flagOf(storyOf(off), 'greyhand.unmasked')).toBe(true);
    expect(maskDue(off)).toBe(false);
    expect(unmask(off)).toBe(off);
  });
});
