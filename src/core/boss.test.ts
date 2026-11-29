import { describe, expect, it } from 'vitest';
import { chooseAction } from './ai';
import { BOSS_PHASE2_AT, BOSS_RAGE_POWER, createCombat, performAction } from './combat';
import { enterRoom, nextRooms, roomFoe, startRun } from './dungeon';
import type { DungeonRun } from './dungeon';
import type { SavedCharacter } from './save';
import { newStory } from './story';
import type { CombatEvent, CombatState, FighterSetup } from './types';
import { findWeapon } from './weapons';
import { generateEnemy } from './enemies';
import { DEFAULT_LOOK } from '../rig/PaperRig';

const ATTRS = { might: 8, agility: 8, precision: 8, guard: 8, vitality: 8, stamina: 8, charm: 5, arcana: 2 };
const hero = (): SavedCharacter => ({
  name: 'Blank', level: 10, experience: 0, gold: 50, inventory: [], look: DEFAULT_LOOK, attributes: ATTRS,
  story: { ...newStory(), day: 5 },
});
function toBoss(run: DungeonRun): DungeonRun {
  let r = run;
  while (nextRooms(r).length) r = enterRoom(r, nextRooms(r)[0].id);
  return r;
}

/** both sides by their AI until someone falls */
function fightOut(start: CombatState, seed: number): { state: CombatState; events: CombatEvent[]; picks: { phase: 1 | 2; kind: string }[] } {
  let state = start;
  let rng = seed >>> 0;
  const events: CombatEvent[] = [];
  const picks: { phase: 1 | 2; kind: string }[] = [];
  for (let i = 0; i < 400 && state.winner === null; i++) {
    const boss = state.fighters[state.active].boss;
    const decision = chooseAction(state, 'aggressor', rng);
    rng = decision.rngState;
    if (boss) picks.push({ phase: boss.phase, kind: decision.action });
    const result = performAction(state, decision.action);
    if (!result.ok) throw new Error(result.reason);
    state = result.state;
    events.push(...result.events);
  }
  return { state, events, picks };
}

describe('a boss of two phases (#61)', () => {
  const run = toBoss(startRun(hero(), 'flooded-mines', 7));
  const foe = roomFoe(run, run.at!);
  const bossSetup: FighterSetup = { name: foe.name, level: foe.level, attributes: foe.attributes, equipment: foe.equipment, boss: {} };
  // a hero at the boss's level, as well-built and well-armed as a gladiator of that league
  const rival = generateEnemy(11, foe.level, 'gold');
  const HERO: FighterSetup = { name: 'Blank', level: foe.level, attributes: foe.attributes, equipment: rival.equipment };

  it('the Flooded Mines end with the Foreman Below, a boss swinging a hammer for his pickaxe', () => {
    expect(foe).toMatchObject({ name: 'The Foreman Below', boss: true });
    expect(findWeapon(foe.equipment.weapon!)!.family).toBe('hammer');
    expect(foe.look.weapon).toBe(foe.equipment.weapon);
    const first = toBoss(startRun(hero(), 'port-sewers', 7));
    expect(roomFoe(first, first.at!).boss).toBe(true);
    // ordinary rooms hold no boss
    const entry = enterRoom(startRun(hero(), 'flooded-mines', 7), nextRooms(startRun(hero(), 'flooded-mines', 7))[0].id);
    expect(roomFoe(entry, entry.at!).boss).toBeUndefined();
  });

  it('turns enraged once, at half its health: harder blows, full energy, a phase event', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const start = createCombat(seed, HERO, bossSetup);
      expect(start.fighters.enemy.boss).toEqual({ phase: 1, phase2At: BOSS_PHASE2_AT });
      const { state, events } = fightOut(start, seed);
      const phases = events.filter((e) => e.type === 'phase');
      const enemy = state.fighters.enemy;
      if (enemy.health <= enemy.stats.maxHealth * BOSS_PHASE2_AT || state.winner === 'player') {
        expect(phases).toEqual([{ type: 'phase', fighter: 'enemy', phase: 2 }]);
        expect(enemy.boss!.phase).toBe(2);
        expect(enemy.stats.attackPower).toBe(Math.round(start.fighters.enemy.stats.attackPower * BOSS_RAGE_POWER));
        const at = events.findIndex((e) => e.type === 'phase');
        expect(events[at + 1]).toMatchObject({ type: 'energy', fighter: 'enemy', to: enemy.stats.maxEnergy });
      } else expect(phases).toEqual([]);
    }
  });

  it('changes its attacks in the second phase: slow heavy blows first, then charges and quick blows', () => {
    const picks = Array.from({ length: 30 }, (_, i) => fightOut(createCombat(i + 1, HERO, bossSetup), i + 1).picks).flat();
    const share = (phase: 1 | 2, kinds: string[]) => {
      const of = picks.filter((p) => p.phase === phase);
      return of.filter((p) => kinds.includes(p.kind)).length / of.length;
    };
    expect(share(1, ['power'])).toBeGreaterThan(share(2, ['power']));
    expect(share(2, ['charge', 'quick'])).toBeGreaterThan(share(1, ['charge', 'quick']) + 0.15);
    expect(share(2, ['block'])).toBeLessThan(share(1, ['block']));
  });

  it('can be beaten: a hero its equal wins often, if less often than against the same foe without its phases', () => {
    const wins = (enemy: FighterSetup) => Array.from({ length: 60 }, (_, i) => fightOut(createCombat(i + 100, HERO, enemy), i + 100).state.winner)
      .filter((w) => w === 'player').length;
    const boss = wins(bossSetup);
    const plain = wins({ ...bossSetup, boss: undefined });
    expect(boss).toBeGreaterThanOrEqual(15);
    expect(boss).toBeLessThanOrEqual(plain + 6);
  });
});
