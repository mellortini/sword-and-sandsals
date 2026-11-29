/**
 * Dungeons in the 1D combat (#307, docs/SCENARIUSZ.md 5.6): a map of rooms grown from a seed, walked row by row from the
 * entrance to the boss. Rooms: fight, elite, boss, trap (an attribute check in %), chest, shrine (rest), event, Old
 * Mikołaj (trade and a gift) and treasure. Health carries from room to room. The hero may leave at any time with the
 * loot; falling in a fight keeps only half of it. With a ludus, up to two wards come along: before each fight one of the
 * party steps out, and the others give an aura (+1 Guard each).
 *
 * Pure functions on `DungeonRun`; the scene (#308) shows the map, fights the rooms with the combat core and calls
 * `afterRoomFight`. `settleRun` brings the run home: gold, health, the day it took, and Brann's ore for his trial.
 */
import { generateEnemy } from './enemies';
import type { GeneratedEnemy } from './enemies';
import { LEAGUE_MAX_TIER } from './leagues';
import type { League } from './leagues';
import { WEAPONS } from '../data/weapons';
import { nextRandom } from './rng';
import type { SavedCharacter } from './save';
import { passTime, setFlag, storyOf } from './story';
import { recoverFromDefeat, templeHealingQuote } from './temple';
import { findMaster } from '../data/masters';
import { trialStatus, winTrial } from './trials';
import type { Attribute } from './dialogue';
import { findDungeon } from '../data/dungeons';
import type { DungeonDef } from '../data/dungeons';

export const ROOM_KINDS = ['fight', 'elite', 'boss', 'trap', 'chest', 'shrine', 'event', 'merchant', 'treasure'] as const;
export type RoomKind = (typeof ROOM_KINDS)[number];

export interface DungeonRoom {
  readonly id: string;
  readonly kind: RoomKind;
  /** row on the map: 0 is the first room, the last row is the boss */
  readonly depth: number;
  /** the rooms of the next row it leads to */
  readonly next: readonly string[];
}

export interface DungeonMap {
  readonly dungeon: string;
  readonly seed: number;
  readonly rooms: readonly DungeonRoom[];
}

export interface DungeonLoot {
  readonly gold: number;
  /** story flags won (the boss's prize) */
  readonly flags: readonly string[];
  /** remedies found or given (combat item ids, e.g. Old Mikołaj's gift) */
  readonly potions: readonly string[];
}

export type RunEnd = 'cleared' | 'left' | 'lost';

export interface DungeonRun {
  readonly map: DungeonMap;
  /** the room the party stands in; undefined at the entrance */
  readonly at?: string;
  readonly visited: readonly string[];
  readonly health: number;
  readonly maxHealth: number;
  readonly hero: { readonly level: number };
  /** wards along (ids) and their health in the run; a beaten ward is out of the run */
  readonly party: readonly { readonly id: string; readonly health: number; readonly out?: boolean }[];
  readonly loot: DungeonLoot;
  readonly ended?: RunEnd;
  /** Old Mikołaj gives his gift once a run */
  readonly gift?: boolean;
}

const roller = (seed: number) => {
  let s = seed >>> 0 || 1;
  return () => {
    const next = nextRandom(s);
    s = next.state;
    return next.value;
  };
};

/** the middle rooms' chances, in tenths */
const MIDDLE: readonly (readonly [RoomKind, number])[] = [
  ['fight', 34], ['elite', 10], ['trap', 12], ['chest', 12], ['shrine', 10], ['event', 12], ['merchant', 5], ['treasure', 5],
];

/**
 * The map: rows of one to three rooms from a fight at the entrance to the boss, each room leading to one or two rooms
 * of the next row, every room reachable. 8-14 rooms by the dungeon's range; a shrine waits before the boss.
 */
export function generateDungeon(seed: number, dungeonId: string, extraRows = 0): DungeonMap {
  const def = findDungeon(dungeonId);
  if (!def) throw new RangeError(`No dungeon ${dungeonId}.`);
  const roll = roller(seed);
  const [min, max] = def.rooms;
  const target = Math.min(max + extraRows * 2, min + Math.floor(roll() * (max - min + 1)) + extraRows * 2);
  // rows: the first and the last two (shrine, boss) have one room; the middle ones 1-3 until the count is met
  const middleRooms = target - 3;
  const widths: number[] = [];
  let left = middleRooms;
  while (left > 0) {
    const w = Math.min(left, left > 3 ? 2 + Math.floor(roll() * 2) : left);
    widths.push(w);
    left -= w;
  }
  const rows: RoomKind[][] = [['fight'], ...widths.map((w) => Array.from({ length: w }, () => pickMiddle(roll()))), ['shrine'], ['boss']];
  const ids = rows.map((row, depth) => row.map((_, i) => `r${depth}-${i}`));
  const rooms: DungeonRoom[] = [];
  rows.forEach((row, depth) => row.forEach((kind, i) => {
    const nextRow = ids[depth + 1] ?? [];
    let next: string[] = [];
    if (nextRow.length) {
      // the room straight ahead (by position), and now and then a neighbour
      const ahead = Math.min(nextRow.length - 1, Math.round((i / Math.max(1, row.length - 1)) * (nextRow.length - 1)));
      next = [nextRow[ahead]];
      const side = ahead + (roll() < 0.5 ? -1 : 1);
      if (nextRow.length > 1 && side >= 0 && side < nextRow.length && roll() < 0.6) next.push(nextRow[side]);
    }
    rooms.push({ id: ids[depth][i], kind, depth, next });
  }));
  // every room of a row must be reachable from the row before
  for (let depth = 1; depth < ids.length; depth++) {
    for (const id of ids[depth]) {
      if (rooms.some((r) => r.next.includes(id))) continue;
      const i = Number(id.split('-')[1]);
      const prevRow = ids[depth - 1];
      const from = rooms.find((r) => r.id === prevRow[Math.min(prevRow.length - 1, i)])!;
      rooms[rooms.indexOf(from)] = { ...from, next: [...from.next, id] };
    }
  }
  return { dungeon: def.id, seed: seed >>> 0, rooms };
}

function pickMiddle(r: number): RoomKind {
  const total = MIDDLE.reduce((s, [, w]) => s + w, 0);
  let x = r * total;
  for (const [kind, w] of MIDDLE) {
    if (x < w) return kind;
    x -= w;
  }
  return 'fight';
}

export const roomOf = (run: DungeonRun, id: string | undefined) => run.map.rooms.find((r) => r.id === id);

/** a run from the entrance: the hero's health as it is, wards along with theirs */
export function startRun(character: SavedCharacter, dungeonId: string, seed: number, party: readonly { id: string; health: number }[] = []): DungeonRun {
  const def = findDungeon(dungeonId);
  if (!def) throw new RangeError(`No dungeon ${dungeonId}.`);
  const { maxHealth } = templeHealingQuote(character);
  const cleared = storyOf(character).flags[`dungeon.${def.id}.cleared`];
  const extra = def.endless && typeof cleared === 'number' ? cleared : 0;
  return {
    map: generateDungeon(seed, dungeonId, extra), visited: [], maxHealth,
    health: Math.max(1, Math.min(maxHealth, character.health ?? maxHealth)),
    hero: { level: character.level }, party: party.slice(0, 2).map((p) => ({ ...p })),
    loot: { gold: 0, flags: [], potions: [] },
  };
}

/** where the party can go now: the first room, or the rooms the current one leads to */
export function nextRooms(run: DungeonRun): DungeonRoom[] {
  if (run.ended) return [];
  const here = roomOf(run, run.at);
  const ids = here ? here.next : run.map.rooms.filter((r) => r.depth === 0).map((r) => r.id);
  return run.map.rooms.filter((r) => ids.includes(r.id));
}

/** step into a room the map leads to */
export function enterRoom(run: DungeonRun, roomId: string): DungeonRun {
  if (!nextRooms(run).some((r) => r.id === roomId)) throw new RangeError('That room is not the next one.');
  return { ...run, at: roomId, visited: [...run.visited, roomId] };
}

const leagueOf = (level: number): League => (level <= 4 ? 'bronze' : level <= 10 ? 'silver' : level <= 16 ? 'gold' : level <= 22 ? 'champion' : 'legend');

/** a room's foe; the boss (#61) fights in two phases, bigger, with its dungeon's weapon */
export interface DungeonFoe extends GeneratedEnemy {
  readonly boss?: true;
}

/** the foe of a fight, elite or boss room: grown from the run's seed and the room; elites and the boss are stronger */
export function roomFoe(run: DungeonRun, roomId: string): DungeonFoe {
  const room = roomOf(run, roomId);
  const def = findDungeon(run.map.dungeon)!;
  if (!room || (room.kind !== 'fight' && room.kind !== 'elite' && room.kind !== 'boss')) throw new RangeError('No foe in this room.');
  const boost = room.kind === 'boss' ? 3 : room.kind === 'elite' ? 2 : 0;
  const level = Math.min(60, Math.max(1, run.hero.level + def.levelEdge + boost));
  const seed = (run.map.seed ^ Math.imul(run.map.rooms.indexOf(room) + 1, 0x9e3779b1)) | 0;
  const foe = generateEnemy(seed, level, leagueOf(level));
  const roll = roller(seed);
  const name = room.kind === 'boss' ? def.boss : def.foes[Math.floor(roll() * def.foes.length)];
  const edge = room.kind === 'fight' ? 0 : room.kind === 'elite' ? 2 : 3;
  const attributes = Object.fromEntries(Object.entries(foe.attributes).map(([k, v]) => [k, v + edge])) as unknown as GeneratedEnemy['attributes'];
  if (room.kind === 'boss') {
    // the boss's own weapon: the best of its family it can carry at this level
    const weapon = def.bossWeapon && WEAPONS.filter((w) => w.family === def.bossWeapon && w.tier <= LEAGUE_MAX_TIER[leagueOf(level)] && w.minLevel <= level).at(-1);
    const equipment = weapon ? { ...foe.equipment, weapon: weapon.id } : foe.equipment;
    const look = weapon ? { ...foe.look, weapon: weapon.id } : foe.look;
    return { ...foe, name, attributes, equipment, look, boss: true };
  }
  return { ...foe, name: room.kind === 'elite' ? `${name}, the Elite` : name, attributes };
}

/** gold a won fight leaves: more for elites and the boss, more deeper down */
export function fightGold(run: DungeonRun, room: DungeonRoom): number {
  const base = 8 + run.hero.level * 2 + room.depth * 2;
  return Math.round(base * (room.kind === 'boss' ? 4 : room.kind === 'elite' ? 2 : 1));
}

/** the party's aura before a fight: +1 Guard for each ward who does not step out */
export const partyAura = (run: DungeonRun, fighter: 'hero' | string) =>
  run.party.filter((p) => !p.out && p.id !== fighter).length;

/**
 * After a room's fight. The hero fought: a loss ends the run (`lost`, half the loot kept), a win takes the gold and,
 * from the boss, the prize, and clears the dungeon. A ward fought: its health is kept; beaten, it is out of the run and
 * the hero goes on (no gold for that room).
 */
export function afterRoomFight(run: DungeonRun, fighter: 'hero' | string, won: boolean, healthLeft: number): DungeonRun {
  const room = roomOf(run, run.at);
  if (!room || run.ended) return run;
  if (fighter !== 'hero') {
    const party = run.party.map((p) => (p.id === fighter ? { ...p, health: Math.max(0, Math.round(healthLeft)), ...(!won && { out: true }) } : p));
    if (!won) return { ...run, party };
    return winRoom({ ...run, party }, room);
  }
  if (!won) return loseRun({ ...run, health: 0 });
  return winRoom({ ...run, health: Math.max(1, Math.round(healthLeft)) }, room);
}

function winRoom(run: DungeonRun, room: DungeonRoom): DungeonRun {
  const def = findDungeon(run.map.dungeon)!;
  const gold = run.loot.gold + fightGold(run, room);
  const flags = room.kind === 'boss' && def.prize ? [...run.loot.flags, def.prize.flag] : run.loot.flags;
  return { ...run, loot: { ...run.loot, gold, flags }, ...(room.kind === 'boss' && { ended: 'cleared' as const }) };
}

/** a trap's check: the attribute it tests and the chance to slip it, as a dialogue check (50% at the difficulty) */
export function trapCheck(run: DungeonRun, attributes: SavedCharacter['attributes']): { attribute: Attribute; chance: number } {
  const room = roomOf(run, run.at);
  const roll = roller((run.map.seed ^ (room?.depth ?? 0) * 7919) >>> 0);
  const attribute = (['agility', 'precision', 'guard'] as const)[Math.floor(roll() * 3)];
  const difficulty = 5 + Math.round(run.hero.level / 3) + (room?.depth ?? 0);
  return { attribute, chance: Math.max(5, Math.min(95, 50 + 8 * (attributes[attribute] - difficulty))) };
}

/** a trap sprung or slipped: a failed check costs a fifth of the maximum health (never the last point) */
export function springTrap(run: DungeonRun, attributes: SavedCharacter['attributes'], roll01: number): { run: DungeonRun; slipped: boolean; damage: number } {
  const { chance } = trapCheck(run, attributes);
  if (roll01 * 100 < chance) return { run, slipped: true, damage: 0 };
  const damage = Math.min(run.health - 1, Math.round(run.maxHealth / 5));
  return { run: { ...run, health: run.health - damage }, slipped: false, damage };
}

/** a chest or a treasure: gold (a treasure much more), now and then a remedy */
export function openChest(run: DungeonRun, roll01: number): { run: DungeonRun; gold: number; potion?: string } {
  const room = roomOf(run, run.at);
  const treasure = room?.kind === 'treasure';
  const gold = Math.round((10 + run.hero.level * 3) * (treasure ? 3 : 1) * (0.7 + roll01 * 0.6));
  const potion = roll01 < (treasure ? 0.5 : 0.25) ? 'glue-tonic' : undefined;
  return {
    run: { ...run, loot: { ...run.loot, gold: run.loot.gold + gold, potions: potion ? [...run.loot.potions, potion] : run.loot.potions } },
    gold, ...(potion && { potion }),
  };
}

/** a shrine: rest, a third of the maximum health back, for the hero and the wards still in */
export function restAtShrine(run: DungeonRun): DungeonRun {
  const heal = Math.round(run.maxHealth / 3);
  return { ...run, health: Math.min(run.maxHealth, run.health + heal) };
}

export type DungeonEvent = 'coins' | 'spring' | 'collapse' | 'nothing';

/** an event room: a purse in the dust, a clear spring, a ceiling that gives, or nothing at all */
export function roomEvent(run: DungeonRun, roll01: number): { run: DungeonRun; event: DungeonEvent } {
  if (roll01 < 0.3) return { run: { ...run, loot: { ...run.loot, gold: run.loot.gold + 15 + run.hero.level } }, event: 'coins' };
  if (roll01 < 0.55) return { run: { ...run, health: Math.min(run.maxHealth, run.health + Math.round(run.maxHealth / 6)) }, event: 'spring' };
  if (roll01 < 0.75) return { run: { ...run, health: Math.max(1, run.health - Math.round(run.maxHealth / 8)) }, event: 'collapse' };
  return { run, event: 'nothing' };
}

/** Old Mikołaj's price for a healing draught, from the loot */
export const MIKOLAJ_PRICE = 15;

/** Old Mikołaj trades: a draught for loot gold; and once a run he gives one for nothing */
export function mikolaj(run: DungeonRun, buy: boolean): { run: DungeonRun; ok: boolean } {
  if (!run.gift) return { run: { ...run, gift: true, loot: { ...run.loot, potions: [...run.loot.potions, 'glue-tonic'] } }, ok: true };
  if (!buy || run.loot.gold < MIKOLAJ_PRICE) return { run, ok: false };
  return { run: { ...run, loot: { ...run.loot, gold: run.loot.gold - MIKOLAJ_PRICE, potions: [...run.loot.potions, 'glue-tonic'] } }, ok: true };
}

/** leave with everything carried so far */
export const leaveRun = (run: DungeonRun): DungeonRun => (run.ended ? run : { ...run, ended: 'left' });

/** fallen: half the gold and half the remedies are kept, the prize is lost */
export function loseRun(run: DungeonRun): DungeonRun {
  const { gold, potions } = run.loot;
  return { ...run, ended: 'lost', loot: { gold: Math.floor(gold / 2), flags: [], potions: potions.slice(0, Math.floor(potions.length / 2)) } };
}

/**
 * The run brought home: the loot's gold, the remedies into the pack, the health it ended with (a fallen hero is
 * patched up to half), a day or two of the calendar, the prize's flags; a cleared dungeon is remembered (the Pits grow), and the
 * Flooded Mines cleared with the ore complete Brann's trial when the Book of Duels has opened it.
 */
export function settleRun(character: SavedCharacter, run: DungeonRun): SavedCharacter {
  if (!run.ended) throw new RangeError('The run has not ended.');
  const def = findDungeon(run.map.dungeon)!;
  const days = run.visited.length > 6 ? 2 : 1;
  let c: SavedCharacter = passTime({
    ...character,
    gold: character.gold + run.loot.gold,
    health: run.health,
    inventory: [...character.inventory, ...run.loot.potions],
  }, 'dungeon', days);
  let story = storyOf(c);
  for (const flag of run.loot.flags) story = setFlag(story, flag);
  if (run.ended === 'cleared') {
    const key = `dungeon.${def.id}.cleared`;
    const before = story.flags[key];
    story = setFlag(story, key, (typeof before === 'number' ? before : 0) + 1);
  }
  c = { ...c, story };
  // fallen in the dark: patched up to half health, as after a lost bout (#45)
  if (run.ended === 'lost') c = recoverFromDefeat({ ...c, health: 1 });
  if (run.ended === 'cleared' && def.trial) c = completeTrial(c, def);
  return c;
}

function completeTrial(c: SavedCharacter, def: DungeonDef): SavedCharacter {
  const master = findMaster(def.trial!);
  if (!master || !def.prize || storyOf(c).flags[def.prize.flag] !== true) return c;
  if (trialStatus(c, storyOf(c), master.rules) !== 'open') return c;
  return { ...c, story: winTrial(storyOf(c), master.rules) };
}
