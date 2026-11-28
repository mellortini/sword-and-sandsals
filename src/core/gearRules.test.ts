import { describe, expect, it } from 'vitest';
import type { GearRule } from '../data/affixes';
import { createCombat, getActionOptions, performAction } from './combat';
import { equipmentLoadout } from './inventory';
import { rollLoot } from './items';
import type { LootBonus } from './lootId';
import type { CombatAction, CombatEvent, CombatState, FighterSetup } from './types';

type Result = { state: CombatState; events: readonly CombatEvent[] };
type AttackEvent = Extract<CombatEvent, { type: 'attack' }>;

const gear = (loot: Partial<LootBonus>): FighterSetup['equipment'] => ({ loot: { attributes: {}, stats: {}, ...loot } });
const ruled = (...rules: GearRule[]) => gear({ rules });
const strong = { position: 4, attributes: { precision: 60, might: 12 } };
const sturdy = { position: 5, health: 400, attributes: { vitality: 80 } };

function act(state: CombatState, action: CombatAction): Result {
  const r = performAction(state, action);
  if (!r.ok) throw new Error(`${action} refused`);
  return r;
}

/** the first seed whose first player action passes the test */
function find(make: (seed: number) => CombatState, action: CombatAction, ok: (r: Result) => boolean): Result {
  for (let seed = 1; seed < 600; seed++) {
    const r = act(make(seed), action);
    if (ok(r)) return r;
  }
  throw new Error('no seed fits');
}
const attackOf = (r: Result) => r.events.find((e): e is AttackEvent => e.type === 'attack')!;

describe('rules on gear (#356)', () => {
  it('rolls on Epic sometimes and on Legendary always, and reaches the fighter', () => {
    let epicRules = 0, epics = 0;
    for (let seed = 0; seed < 4000; seed++) {
      const { item } = rollLoot(seed * 7919, 40);
      if (item.rarity !== 'epic') continue;
      epics++;
      if (item.affixes.some((a) => a.modifier.kind === 'rule')) epicRules++;
    }
    expect(epicRules / epics).toBeGreaterThan(0.3);
    expect(epicRules / epics).toBeLessThan(0.7);
    const loadout = equipmentLoadout({ armor: 'armor6|legendary|ox2,hale10,iron-skin1', weapon: 'sword5|epic|keen4,stunning1' });
    expect(loadout.loot?.rules).toEqual(['iron_skin', 'stunning_blows']);
    expect(createCombat(1, { equipment: loadout }, {}).fighters.player.gear?.rules).toEqual(['iron_skin', 'stunning_blows']);
  });

  it('Stunning Blows: a critical stuns', () => {
    const r = find((s) => createCombat(s, { ...strong, equipment: ruled('stunning_blows') }, sturdy), 'normal',
      (x) => attackOf(x).crit && attackOf(x).damage > 0);
    expect(r.state.fighters.enemy.statuses.some((s) => s.kind === 'stunned') || r.events.some((e) => e.type === 'status' && e.kind === 'stunned')).toBe(true);
  });

  it('Third Time Lucky: the third hit in a row is critical', () => {
    const make = (s: number) => {
      const st = createCombat(s, { ...strong, attributes: { precision: 200 }, equipment: ruled('third_time_lucky') }, sturdy);
      return { ...st, fighters: { ...st.fighters, player: { ...st.fighters.player, hitStreak: 2 } } };
    };
    const r = find(make, 'normal', (x) => attackOf(x).hit && !attackOf(x).blocked);
    expect(attackOf(r).crit).toBe(true);
  });

  it("Thirsty Edge heals 10% of the damage, Butcher's Due a quarter on the felling blow", () => {
    const thirsty = find((s) => createCombat(s, { ...strong, health: 30, equipment: ruled('thirsty_edge') }, sturdy), 'normal',
      (x) => attackOf(x).damage >= 7);
    expect(thirsty.state.fighters.player.health).toBe(30 + Math.round(attackOf(thirsty).damage * 0.1));
    const butcher = find((s) => createCombat(s, { ...strong, health: 20, attributes: { might: 500, precision: 200 }, equipment: ruled('butchers_due') },
      { position: 5, health: 5 }), 'normal', (x) => x.state.fighters.enemy.health === 0);
    const p = butcher.state.fighters.player;
    expect(p.health).toBe(Math.min(p.stats.maxHealth, 20 + Math.round(p.stats.maxHealth * 0.25)));
  });

  it('Mending Guard heals on a block, Spiked Rim throws part of it back', () => {
    const guarded = (rule: GearRule) => (s: number) => {
      const st = createCombat(s, { ...strong }, { position: 5, health: 30, attributes: { guard: 40 }, equipment: ruled(rule) });
      return { ...st, fighters: { ...st.fighters, enemy: { ...st.fighters.enemy, guarding: true } } };
    };
    const mend = find(guarded('mending_guard'), 'normal', (x) => attackOf(x).blocked);
    expect(mend.state.fighters.enemy.health).toBe(34);
    const spiked = find(guarded('spiked_rim'), 'normal', (x) => attackOf(x).blocked);
    expect(attackOf(spiked).reflected).toBeGreaterThan(0);
    expect(spiked.state.fighters.player.health).toBe(spiked.state.fighters.player.stats.maxHealth - attackOf(spiked).reflected!);
  });

  it('Last Stand and Coiled Spring hit harder', () => {
    const avg = (equipment: FighterSetup['equipment'], health?: number, coiled = false) => {
      let total = 0, n = 0;
      for (let s = 1; s < 300; s++) {
        const st = createCombat(s, { ...strong, ...(health && { health }), equipment }, sturdy);
        const ready = coiled ? { ...st, fighters: { ...st.fighters, player: { ...st.fighters.player, coiled: true } } } : st;
        const a = attackOf(act(ready, 'normal'));
        if (a.damage > 0 && !a.crit) { total += a.damage; n++; }
      }
      return total / n;
    };
    const plain = avg(undefined);
    expect(avg(ruled('last_stand'), 10)).toBeGreaterThan(plain * 1.15);
    expect(avg(ruled('last_stand'))).toBeCloseTo(plain, 5);
    expect(avg(undefined, undefined, true)).toBeGreaterThan(plain * 1.1);
    const back = act(createCombat(1, { position: 4, equipment: ruled('coiled_spring') }, { position: 12 }), 'step_back');
    expect(back.state.fighters.player.coiled).toBe(true);
  });

  it('Featherstep jumps for free, Showboat taunts for energy', () => {
    const st = createCombat(1, { position: 4, equipment: ruled('featherstep') }, { position: 12 });
    expect(getActionOptions(st).find((o) => o.action === 'jump')?.energyCost).toBe(0);
    const tired = createCombat(1, { position: 4, equipment: ruled('showboat') }, { position: 12 });
    const low = { ...tired, fighters: { ...tired.fighters, player: { ...tired.fighters.player, energy: 10 } } };
    const taunt = getActionOptions(low).find((o) => o.action === 'taunt')!;
    expect(act(low, 'taunt').state.fighters.player.energy).toBe(10 - taunt.energyCost + 4);
  });

  it('Iron Skin halves the first blow, Sore Loser tears a critical striker', () => {
    let seed = 0;
    const skin = find((s) => { seed = s; return createCombat(s, strong, { ...sturdy, equipment: ruled('iron_skin') }); }, 'normal',
      (x) => attackOf(x).hit && !attackOf(x).blocked && attackOf(x).damage > 0);
    const bare = attackOf(act(createCombat(seed, strong, sturdy), 'normal'));
    expect(attackOf(skin).damage).toBe(Math.floor(bare.damage / 2));
    expect(skin.state.fighters.enemy.skinUsed).toBe(true);
    const sore = find((s) => createCombat(s, strong, { ...sturdy, equipment: ruled('sore_loser') }), 'normal',
      (x) => attackOf(x).crit && attackOf(x).damage > 0);
    expect(sore.state.fighters.player.statuses.some((s) => s.kind === 'torn')).toBe(true);
  });

  it('regeneration and on-hit statuses work again', () => {
    let st = createCombat(5, { equipment: gear({ regeneration: 2 }), health: 20, position: 2 }, { position: 18 });
    st = act(act(st, 'rest').state, 'rest').state;
    expect(st.fighters.player.health).toBe(22);
    const burn = find((s) => createCombat(s, { ...strong, equipment: gear({ onHit: [{ status: 'burning', chance: 100 }] }) }, sturdy), 'normal',
      (x) => attackOf(x).damage > 0);
    expect(burn.state.fighters.enemy.statuses.some((s) => s.kind === 'burning')).toBe(true);
  });
});
