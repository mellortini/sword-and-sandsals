import type { Attributes } from './types';

/** every attribute a fighter has when nothing else is written; a leaf module, so the ladder data can use it (#379) */
export const DEFAULT_ATTRIBUTES: Readonly<Attributes> = {
  might: 5, agility: 5, precision: 5, guard: 5, vitality: 5, stamina: 5, charm: 5, arcana: 5,
};
