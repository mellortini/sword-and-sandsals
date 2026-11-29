import { describe, expect, it } from 'vitest';
import { chooseAction } from './ai';
import { createCombat, performAction } from './combat';
import { FINAL_BOUT, SCROLL_RHYTHM, finalEdge, finalLocked, readScroll, scrollDue } from './finale';
import type { SavedCharacter } from './save';
import { flagOf, newStory, setFlag, storyOf } from './story';
import type { CombatEvent, CombatState, FighterSetup } from './types';
import { findDungeon } from '../data/dungeons';
import { FINALE, THE_LAST_SCROLL, sceneAfter } from '../data/story';
import { AURELON_TOURNAMENT } from '../data/tournament';
import { DEFAULT_LOOK } from '../rig/PaperRig';

const hero = (flags: Record<string, boolean> = {}): SavedCharacter => {
  let story = { ...newStory(), act: 4, day: 150 };
  for (const [k, v] of Object.entries(flags)) story = setFlag(story, k, v);
  return {
    name: 'Blank', level: 58, experience: 0, gold: 300, inventory: [], look: DEFAULT_LOOK,
    attributes: { might: 30, agility: 22, precision: 26, guard: 22, vitality: 28, stamina: 24, charm: 12, arcana: 2 }, story,
  };
};
const corvin = AURELON_TOURNAMENT.at(-1)!;

describe('the finale (#316)', () => {
  it('brings the First Step’s last scroll out of his tomb, read once', () => {
    const tomb = findDungeon('first-step-tomb')!;
    expect(tomb).toMatchObject({ place: 'kamionka', noTechniques: true });
    expect(tomb.prize!.flag).toBe('firststep.scroll');
    const carried = hero({ 'firststep.scroll': true });
    expect(scrollDue(hero())).toBe(false);
    expect(scrollDue(carried)).toBe(true);
    expect(flagOf(storyOf(readScroll(carried)), 'firststep.read')).toBe(true);
    expect(scrollDue(readScroll(carried))).toBe(false);
    expect(THE_LAST_SCROLL.shots[0].lines.join(' ')).toContain('after the other six have failed');
  });

  it('keeps the final with Corvin shut until the scroll is home, and plays the Seventh Step after it', () => {
    expect(FINAL_BOUT).toBe('tournament-final');
    expect(finalLocked(hero(), FINAL_BOUT)).toBe(true);
    expect(finalLocked(hero({ 'firststep.scroll': true }), FINAL_BOUT)).toBe(false);
    expect(finalLocked(hero(), 'tournament-semi')).toBe(false);
    expect(sceneAfter(FINAL_BOUT)).toBe(FINALE[0]);
  });

  it('gives the scroll’s hero half the Rhythm and the full Seventh Step in the final only', () => {
    expect(finalEdge(hero({ 'firststep.scroll': true }), FINAL_BOUT)).toEqual({ rhythmStart: SCROLL_RHYTHM, fullStep: true });
    expect(finalEdge(hero(), FINAL_BOUT)).toEqual({});
    expect(finalEdge(hero({ 'firststep.scroll': true }), 'tournament-semi')).toEqual({});
    expect(createCombat(1, { rhythmStart: SCROLL_RHYTHM }, {}).fighters.player.rhythm).toBe(SCROLL_RHYTHM);
  });

  it('the full Seventh Step cannot be blocked; the ordinary one can', () => {
    const blockedShare = (full: boolean) => {
      let blocked = 0;
      for (let seed = 1; seed <= 60; seed++) {
        const player: FighterSetup = { equipment: { weapon: 'sword3' }, rhythmStart: 100, ...(full && { fullStep: true }), position: 8 };
        let state = createCombat(seed, { ...player }, { equipment: { weapon: 'sword3', offHand: 'shield3' }, attributes: { guard: 30 }, position: 10 });
        state = performAction(state, 'rest').state;    // the hero waits
        state = performAction(state, 'block').state;   // the foe guards
        const r = performAction(state, 'normal');
        const attack = r.events.find((e) => e.type === 'attack');
        if (attack?.type === 'attack' && attack.blocked) blocked++;
      }
      return blocked;
    };
    expect(blockedShare(true)).toBe(0);
    expect(blockedShare(false)).toBeGreaterThan(0);
  });

  it('Corvin uses the Masters’ techniques in the final', () => {
    let techniques = 0;
    for (let seed = 1; seed <= 12; seed++) {
      let state: CombatState = createCombat(seed, { level: 58, attributes: hero().attributes, equipment: corvin.setup.equipment }, corvin.setup);
      let rng = seed;
      const events: CombatEvent[] = [];
      for (let i = 0; i < 300 && state.winner === null; i++) {
        const d = chooseAction(state, 'aggressor', rng);
        rng = d.rngState;
        const r = performAction(state, d.action);
        state = r.state;
        events.push(...r.events);
      }
      techniques += events.filter((e) => e.type === 'technique' && e.fighter === 'enemy').length;
    }
    expect(techniques).toBeGreaterThanOrEqual(3);
  });
});
