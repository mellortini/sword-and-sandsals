/**
 * The dungeons (#307, docs/SCENARIUSZ.md 2 and 5.6): a map of 8-14 rooms fought through in the 1D combat, HP carried
 * from room to room. Each has its surroundings (dark, water, wind), its foes' names and its boss; the Flooded Mines are
 * Brann the Anvil's trial (#296), the First Step's tomb shuts out the Masters' techniques, the Pits never end.
 */
import type { PlaceId } from './kingdom';
import type { WeaponFamily } from './weapons';

export type DungeonSurroundings = 'dark' | 'water' | 'wind';

export interface DungeonDef {
  readonly id: string;
  readonly name: string;
  readonly surroundings: DungeonSurroundings;
  /** the place on the kingdom's map (#68) whose gate leads down to it (#313) */
  readonly place: PlaceId;
  /** rooms on the map, at least and at most */
  readonly rooms: readonly [number, number];
  /** foes' level over the hero's */
  readonly levelEdge: number;
  readonly foes: readonly string[];
  readonly boss: string;
  /** the Master's trial it is (Brann's: bring back the ore) */
  readonly trial?: string;
  /** what the boss leaves besides gold: a story flag and its name (Brann's ore) */
  readonly prize?: { readonly flag: string; readonly name: string };
  /** no Masters' techniques here: only the hero's Rhythm */
  readonly noTechniques?: boolean;
  /** the map grows a row every time it is cleared (postgame) */
  readonly endless?: boolean;
  /** its background behind the fights, under assets/ (blender/dungeon_bg.py); without one the scene draws a vault */
  readonly picture?: string;
  /** the weapon family its boss swings (#61: the Foreman's pickaxe is a hammer); without one, a sword */
  readonly bossWeapon?: WeaponFamily;
}

export const DUNGEONS: readonly DungeonDef[] = [
  {
    // #309: the smugglers' hounds and the sewer rats come with the beasts' puppets (#60)
    id: 'port-sewers', name: 'The Port Sewers', surroundings: 'dark', place: 'brackwater', rooms: [8, 10], levelEdge: 0,
    foes: ['Sewer Rat-catcher', 'Smuggler', 'Drowned Tom\'s Crew'], boss: 'The Houndmaster', picture: 'bg/dungeon_port_sewers.jpg',
  },
  {
    id: 'flooded-mines', name: 'The Flooded Mines', surroundings: 'water', place: 'kragmoor', rooms: [10, 12], levelEdge: 1,
    foes: ['Pit Scavenger', 'Collapsed Shift', 'Ore Thief'], boss: 'The Foreman Below', trial: 'brann', prize: { flag: 'brann.ore', name: 'Brann’s ore' }, picture: 'bg/dungeon_flooded_mines.jpg',
    bossWeapon: 'hammer',
  },
  {
    id: 'dune-tombs', name: 'The Tombs Under the Dune', surroundings: 'wind', place: 'red-sands', rooms: [10, 13], levelEdge: 2,
    foes: ['Tomb Robber', 'Sand Wraith', 'Dune Guard'], picture: 'bg/dungeon_dune_tombs.jpg',
    // #314: the Grey Hand waits at the bottom; beaten, he leaves his mask
    boss: 'The Grey Hand', prize: { flag: 'greyhand.mask', name: 'the Grey Hand’s mask' },
  },
  {
    id: 'arena-crypts', name: 'The Crypts Under the Arena', surroundings: 'dark', place: 'aurelon', rooms: [11, 13], levelEdge: 2,
    foes: ['Crypt Warden', 'Forgotten Gladiator', 'Bone Collector'], boss: 'The First Champion', picture: 'bg/dungeon_arena_crypts.jpg',
    // #315: below the bones, Corvin's ledgers: proof of his crimes
    prize: { flag: 'corvin.ledgers', name: 'Corvin’s ledgers' },
  },
  {
    id: 'first-step-tomb', name: 'The Tomb of the First Step', surroundings: 'dark', place: 'kamionka', rooms: [12, 14], levelEdge: 3,
    foes: ['Grey Hand\'s Man', 'Tomb Sentinel', 'Old Order Shade'], boss: 'The Keeper of the Last Scroll', noTechniques: true, picture: 'bg/dungeon_first_step_tomb.jpg',
    // #316: the First Step's last scroll; it opens the Great Tournament's final
    prize: { flag: 'firststep.scroll', name: 'the First Step’s last scroll' },
  },
  {
    id: 'the-pits', name: 'The Pits', surroundings: 'dark', place: 'brackwater', rooms: [8, 14], levelEdge: 3,
    foes: ['Pit Fighter', 'Chained Brute', 'Pit Champion'], boss: 'The Pit Master', endless: true, picture: 'bg/dungeon_the_pits.jpg',
  },
];

export const findDungeon = (id: string) => DUNGEONS.find((d) => d.id === id);
