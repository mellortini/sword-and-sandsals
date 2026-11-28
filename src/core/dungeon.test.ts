import { describe, expect, it } from 'vitest';
import {
  MIKOLAJ_PRICE, ROOM_KINDS, afterRoomFight, enterRoom, fightGold, generateDungeon, leaveRun, loseRun, mikolaj, nextRooms,
  openChest, partyAura, restAtShrine, roomEvent, roomFoe, settleRun, springTrap, startRun, trapCheck,
} from './dungeon';
import type { DungeonRun } from './dungeon';
import type { SavedCharacter } from './save';
import { newStory } from './story';
import { learnedTechniques } from './techniques';
import { DUNGEONS } from '../data/dungeons';
import { DEFAULT_LOOK } from '../rig/PaperRig';

const hero = (change: Partial<SavedCharacter> = {}): SavedCharacter => ({
  name: 'Blank', level: 10, experience: 0, gold: 50, inventory: [], look: DEFAULT_LOOK,
  attributes: { might: 8, agility: 8, precision: 8, guard: 8, vitality: 8, stamina: 8, charm: 5, arcana: 2 },
  story: { ...newStory(), day: 5 }, ...change,
});
/** walk the map along the first door each time, to the boss room */
function toBoss(run: DungeonRun): DungeonRun {
  let r = run;
  while (nextRooms(r).length) {
    r = enterRoom(r, nextRooms(r)[0].id);
    if (r.map.rooms.find((x) => x.id === r.at)!.kind === 'boss') break;
  }
  return r;
}

describe('dungeons (#307)', () => {
  it('grow the same map from the same seed: 8-14 rooms, a fight first, a shrine, then the boss, every room reachable', () => {
    for (const def of DUNGEONS) {
      for (let seed = 1; seed <= 40; seed++) {
        const map = generateDungeon(seed, def.id);
        expect(generateDungeon(seed, def.id)).toEqual(map);
        const n = map.rooms.length;
        expect(n, `${def.id} ${seed}`).toBeGreaterThanOrEqual(def.rooms[0]);
        expect(n).toBeLessThanOrEqual(def.rooms[1]);
        const depth = Math.max(...map.rooms.map((r) => r.depth));
        expect(map.rooms.filter((r) => r.depth === 0).map((r) => r.kind)).toEqual(['fight']);
        expect(map.rooms.filter((r) => r.depth === depth).map((r) => r.kind)).toEqual(['boss']);
        expect(map.rooms.filter((r) => r.depth === depth - 1).map((r) => r.kind)).toEqual(['shrine']);
        for (const room of map.rooms) {
          if (room.depth > 0) expect(map.rooms.some((r) => r.next.includes(room.id)), `${room.id} reachable`).toBe(true);
          if (room.depth < depth) expect(room.next.length).toBeGreaterThan(0);
          for (const id of room.next) expect(map.rooms.find((r) => r.id === id)!.depth).toBe(room.depth + 1);
        }
      }
    }
    const kinds = new Set(Array.from({ length: 60 }, (_, s) => generateDungeon(s + 1, 'arena-crypts').rooms.map((r) => r.kind)).flat());
    expect([...kinds].sort()).toEqual([...ROOM_KINDS].sort());
    expect(() => generateDungeon(1, 'nope')).toThrow(RangeError);
  });

  it('walks room by room, health carried', () => {
    let run = startRun(hero({ health: 40 }), 'port-sewers', 9);
    expect(run.health).toBe(40);
    expect(nextRooms(run).map((r) => r.depth)).toEqual([0]);
    expect(() => enterRoom(run, 'r5-0')).toThrow(RangeError);
    run = enterRoom(run, 'r0-0');
    const foe = roomFoe(run, 'r0-0');
    expect(roomFoe(run, 'r0-0')).toEqual(foe);
    expect(['Sewer Rat-catcher', 'Smuggler', 'Drowned Tom\'s Crew']).toContain(foe.name);
    run = afterRoomFight(run, 'hero', true, 31);
    expect(run.health).toBe(31);
    expect(run.loot.gold).toBe(fightGold(run, run.map.rooms[0]));
    expect(nextRooms(run).every((r) => r.depth === 1)).toBe(true);
  });

  it('the boss is stronger and clears the dungeon; the Mines leave Brann’s ore', () => {
    let run = toBoss(startRun(hero(), 'flooded-mines', 3));
    const boss = roomFoe(run, run.at!);
    expect(boss.name).toBe('The Foreman Below');
    expect(boss.level).toBeGreaterThan(10);
    run = afterRoomFight(run, 'hero', true, 20);
    expect(run.ended).toBe('cleared');
    expect(run.loot.flags).toEqual(['brann.ore']);
    expect(nextRooms(run)).toEqual([]);
  });

  it('leave with the loot; fall and keep half', () => {
    const run: DungeonRun = { ...startRun(hero(), 'port-sewers', 1), loot: { gold: 101, flags: ['x'], potions: ['glue-tonic', 'glue-tonic', 'glue-tonic'] } };
    expect(leaveRun(run).ended).toBe('left');
    expect(leaveRun(run).loot.gold).toBe(101);
    const lost = loseRun(run);
    expect(lost).toMatchObject({ ended: 'lost', loot: { gold: 50, flags: [], potions: ['glue-tonic'] } });
    expect(afterRoomFight(enterRoom(run, 'r0-0'), 'hero', false, 0)).toMatchObject({ ended: 'lost', health: 0, loot: { gold: 50 } });
  });

  it('traps test an attribute; chests, shrines, events and Old Mikołaj', () => {
    const run = enterRoom(startRun(hero({ health: 60 }), 'port-sewers', 4), 'r0-0');
    const check = trapCheck(run, hero().attributes);
    expect(['agility', 'precision', 'guard']).toContain(check.attribute);
    expect(check.chance).toBeGreaterThanOrEqual(5);
    expect(springTrap(run, hero().attributes, 0).slipped).toBe(true);
    const sprung = springTrap(run, hero().attributes, 0.999);
    expect(sprung.slipped).toBe(false);
    expect(sprung.run.health).toBe(60 - sprung.damage);
    expect(springTrap({ ...run, health: 1 }, hero().attributes, 0.999).run.health).toBe(1);
    const chest = openChest(run, 0.1);
    expect(chest.gold).toBeGreaterThan(0);
    expect(chest.potion).toBe('glue-tonic');
    expect(restAtShrine({ ...run, health: 1 }).health).toBe(1 + Math.round(run.maxHealth / 3));
    expect(roomEvent(run, 0.1).event).toBe('coins');
    expect(roomEvent(run, 0.9).run).toBe(run);
    const gift = mikolaj(run, false);
    expect(gift.run.loot.potions).toEqual(['glue-tonic']);
    expect(mikolaj(gift.run, true).ok).toBe(false);
    const rich = { ...gift.run, loot: { ...gift.run.loot, gold: 40 } };
    expect(mikolaj(rich, true).run.loot.gold).toBe(40 - MIKOLAJ_PRICE);
  });

  it('wards along: one steps out, the others give an aura; a beaten ward is out, the hero goes on', () => {
    let run = enterRoom(startRun(hero(), 'port-sewers', 2, [{ id: 'stub', health: 50 }, { id: 'bale', health: 90 }, { id: 'x', health: 1 }]), 'r0-0');
    expect(run.party.map((p) => p.id)).toEqual(['stub', 'bale']);
    expect(partyAura(run, 'hero')).toBe(2);
    expect(partyAura(run, 'stub')).toBe(1);
    run = afterRoomFight(run, 'stub', false, 0);
    expect(run.ended).toBeUndefined();
    expect(run.party[0]).toMatchObject({ id: 'stub', out: true });
    expect(partyAura(run, 'hero')).toBe(1);
    expect(run.loot.gold).toBe(0);
  });

  it('settles at home: gold, remedies, health, days; a fallen hero is patched up; Brann’s trial with the ore', () => {
    const cleared: DungeonRun = { ...toBoss(startRun(hero(), 'port-sewers', 5)), ended: 'cleared', health: 33, loot: { gold: 120, flags: [], potions: ['glue-tonic'] } };
    const home = settleRun(hero(), cleared);
    expect(home).toMatchObject({ gold: 170, health: 33, inventory: ['glue-tonic'] });
    expect(home.story!.day).toBeGreaterThan(5);
    expect(home.story!.flags['dungeon.port-sewers.cleared']).toBe(1);
    expect(() => settleRun(hero(), startRun(hero(), 'port-sewers', 1))).toThrow(RangeError);
    const fallen = settleRun(hero(), loseRun(startRun(hero(), 'port-sewers', 1)));
    expect(fallen.health).toBeGreaterThan(1);
    // the Mines: the ore completes Brann's trial once the Book has opened it (value 30)
    const mines = afterRoomFight(toBoss(startRun(hero(), 'flooded-mines', 3)), 'hero', true, 10);
    const closed = settleRun(hero(), mines);
    expect(closed.story!.flags['brann.ore']).toBe(true);
    expect(learnedTechniques(closed.story!)).toEqual([]);
    const book = ['quay-rookie', 'bronze-champion', 'silver-champion', 'gold-champion', 'champion-of-pulpport', 'legend-champion', 'silver-bell', 'gold-ledge', 'champion-lantern', 'legend-rain'];
    const open = settleRun(hero({ leagueWins: book }), mines);
    expect(learnedTechniques(open.story!)).toEqual(['stone_guard']);
  });

  it('the Pits grow every time they are cleared', () => {
    const story = { ...newStory(), flags: { 'dungeon.the-pits.cleared': 3 } };
    expect(startRun(hero({ story }), 'the-pits', 7).map.rooms.length).toBeGreaterThan(14);
  });
});
