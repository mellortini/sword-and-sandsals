import { describe, expect, it } from 'vitest';
import { brannFallDue, brannFalls } from './act2';
import { choose, dialogueProblems } from './dialogue';
import type { SavedCharacter } from './save';
import { flagOf, newStory, storyOf } from './story';
import { templeHealingQuote } from './temple';
import { masterDeadFlag, trialStatus, trialWonFlag, winTrial } from './trials';
import { wardsOf } from './wards';
import { DIALOGUES } from '../data/dialogues';
import { BALE_CHAINS, MAGPIE_PAST, SORREL_JOINS } from '../data/dialogues/act2';
import { DUNGEONS } from '../data/dungeons';
import { findMaster } from '../data/masters';
import { KRAGMOOR_LADDER } from '../data/regions';
import { ACT2, BRANN_FALLS, GREY_HAND_LEAVES, sceneAfter } from '../data/story';
import { DEFAULT_LOOK } from '../rig/PaperRig';

const hero = (change: Partial<SavedCharacter> = {}): SavedCharacter => ({
  name: 'Blank', level: 34, experience: 0, gold: 300, inventory: [], look: DEFAULT_LOOK,
  attributes: { might: 20, agility: 14, precision: 14, guard: 14, vitality: 16, stamina: 14, charm: 6, arcana: 2 },
  story: { ...newStory(), act: 2, day: 60 }, ...change,
});

describe('act 2 in Kragmoor (#313)', () => {
  it('plays a scene after Kragmoor’s bouts, from arrival to its champion, each choice registered and sound', () => {
    const ladder = KRAGMOOR_LADDER.map((b) => b.id);
    for (const scene of ACT2) {
      expect(ladder).toContain(scene.after);
      expect(sceneAfter(scene.after)).toBe(scene);
      if (scene.dialogue) expect(DIALOGUES[scene.dialogue]).toBeDefined();
      for (const shot of scene.shots) expect(shot.image).toMatch(/^story\/act2_a\d\.jpg$/);
    }
    // the champion's scene closes the act and points south
    expect(ACT2.at(-1)!.after).toBe(ladder.at(-1));
    for (const d of [BALE_CHAINS, MAGPIE_PAST, SORREL_JOINS]) expect(dialogueProblems(d)).toEqual([]);
  });

  it('frees Bale three ways, each with its price; freed, he is a ward of the ludus', () => {
    const paid = choose(hero(), BALE_CHAINS, 'chains', 0, 0.5);
    expect(paid.ok && paid.character.gold).toBe(180);
    const night = choose(hero(), BALE_CHAINS, 'chains', 2, 0.5);
    expect(night.ok && storyOf(night.character).reputation).toMatchObject({ underworld: 15, guild: -15 });
    const pits = choose(hero(), BALE_CHAINS, 'chains', 1, 0);
    expect(pits.ok && flagOf(storyOf(pits.character), 'bale.freed')).toBe('pits');
    for (const r of [paid, night, pits]) expect(r.ok && wardsOf(r.character).some((w) => w.id === 'bale')).toBe(true);
    // the pits lost: back to the cage, with the money or the crowbar still open
    const lost = choose(hero(), BALE_CHAINS, 'chains', 1, 0.99);
    expect(lost.ok && lost.next).toBe('pits_lost');
    expect(lost.ok && wardsOf(lost.character).some((w) => w.id === 'bale')).toBe(false);
    // too poor to pay
    expect(choose(hero({ gold: 50 }), BALE_CHAINS, 'chains', 0, 0.5)).toMatchObject({ ok: false, reason: 'unavailable' });
    const left = choose(hero(), BALE_CHAINS, 'chains', 3, 0.5);
    expect(left.ok && flagOf(storyOf(left.character), 'bale.freed')).toBe('left');
  });

  it('D4: forgive Magpie, push him away, or use him as bait for the Grey Hand’s trail', () => {
    const pick = (i: number) => {
      const r = choose(hero(), MAGPIE_PAST, 'truth', i, 0.5);
      return r.ok ? storyOf(r.character) : undefined;
    };
    expect(flagOf(pick(0)!, 'magpie.loyalty')).toBe(100);
    expect(flagOf(pick(1)!, 'magpie.past')).toBe('alone');
    expect([flagOf(pick(2)!, 'magpie.wounded'), flagOf(pick(2)!, 'greyhand.trail')]).toEqual([true, true]);
  });

  it('Sorrel joins the ludus after Kragmoor’s champion', () => {
    for (const i of [0, 1]) {
      const r = choose(hero(), SORREL_JOINS, 'meet', i, 0.5);
      expect(r.ok && wardsOf(r.character).some((w) => w.id === 'sorrel')).toBe(true);
    }
  });

  it('after Brann’s trial the Grey Hand kills him and leaves the hero beaten, once', () => {
    const trial = findMaster('brann')!.rules;
    const before = hero({ story: winTrial(storyOf(hero()), trial) });
    expect(brannFallDue(hero())).toBe(false);
    expect(brannFallDue(before)).toBe(true);
    const after = brannFalls(before);
    const { maxHealth } = templeHealingQuote(after);
    expect(after.health).toBe(Math.round(maxHealth * GREY_HAND_LEAVES));
    expect(flagOf(storyOf(after), masterDeadFlag('brann'))).toBe(true);
    expect(flagOf(storyOf(after), trialWonFlag('brann'))).toBe(true);
    // the technique stays learned, the trial stays won
    expect(trialStatus(after, storyOf(after), trial)).toBe('won');
    expect(brannFallDue(after)).toBe(false);
    expect(brannFalls(after)).toBe(after);
    expect(BRANN_FALLS.shots.length).toBe(2);
  });

  it('opens a gate to a dungeon in every place on the map, the Flooded Mines in Kragmoor', () => {
    expect(DUNGEONS.find((d) => d.id === 'flooded-mines')!.place).toBe('kragmoor');
    expect(new Set(DUNGEONS.map((d) => d.place))).toEqual(new Set(['brackwater', 'kragmoor', 'red-sands', 'aurelon', 'kamionka']));
  });
});
