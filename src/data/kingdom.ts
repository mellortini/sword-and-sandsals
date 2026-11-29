/**
 * The kingdom's map (#68, docs/SCENARIUSZ.md): the five places Bartek's cart goes between. Brackwater is where the
 * career starts; Kragmoor opens after Brackwater's Legend champion (#67), Red Sands and Aurelon with their acts, and
 * Kamionka calls the hero home before the final. Positions are shares of the map picture (blender/world_map.py).
 */
export type PlaceId = 'brackwater' | 'kamionka' | 'kragmoor' | 'red-sands' | 'aurelon';

export interface KingdomPlace {
  readonly id: PlaceId;
  readonly name: string;
  /** one line under its name on the map */
  readonly blurb: string;
  /** the pin on the map picture, as shares of its width and height */
  readonly at: readonly [number, number];
  /** the story act that arriving starts (Kragmoor is act 2) */
  readonly act: number;
  /** why the cart will not go there yet */
  readonly locked: string;
}

export const KINGDOM: readonly KingdomPlace[] = [
  {
    id: 'brackwater', name: 'Brackwater', blurb: 'The port city: five leagues, the ludus, the Guild.', at: [0.3, 0.53], act: 1,
    locked: '',
  },
  {
    id: 'kamionka', name: 'Kamionka', blurb: 'Your village, and the First Step’s tomb under it.', at: [0.43, 0.82], act: 4,
    locked: 'Nothing calls you home yet. Go home when the last scroll does.',
  },
  {
    id: 'kragmoor', name: 'Kragmoor', blurb: 'Rain, mines and Brann the Anvil, up north.', at: [0.44, 0.2], act: 2,
    locked: 'Bartek won’t take a nobody north. Beat the Legend champion of Brackwater first.',
  },
  {
    id: 'red-sands', name: 'Red Sands', blurb: 'The caravan city at the desert’s edge.', at: [0.79, 0.74], act: 3,
    locked: 'The desert road is for those Hask writes to. Beat Kragmoor’s champion first.',
  },
  {
    id: 'aurelon', name: 'Aurelon', blurb: 'The capital and its Great Arena.', at: [0.74, 0.34], act: 4,
    locked: 'The capital doesn’t know your name yet. Beat Red Sands’ champion first.',
  },
];

export const findPlace = (id: string): KingdomPlace | undefined => KINGDOM.find((p) => p.id === id);
