/**
 * Armour set bonuses (#349, docs/BUILDY.md 7.5): three worn pieces of one set (same tier) give a small bonus, all five
 * a rule in the bout as well. Each of the ten sets has its own character, so a weaker full set can beat a mix of
 * better pieces, and loot with affixes tempts to break the set.
 */
import type { StatusKind } from '../core/status';
import type { Attributes, FighterStats } from '../core/types';

/** what a full set changes in a bout; numbers so they add up and default to 0 */
export interface SetRules {
  /** % more gold from a won bout */
  readonly goldBonus: number;
  /** % more crowd favour from every action that raises it */
  readonly crowdBonus: number;
  /** extra crowd favour at the start of a bout */
  readonly crowdStart: number;
  /** energy off every step */
  readonly moveDiscount: number;
  /** health back at the start of each own turn */
  readonly regeneration: number;
  /** % more damage on the first blow after dodging one */
  readonly dodgeStrike: number;
  /** 1: a critical blow tears the opponent */
  readonly critTears: number;
  /** 1: blows never knock the wearer back */
  readonly steadfast: number;
  /** % more damage while the crowd favour is 70 or more */
  readonly crowdFury: number;
  /** × the health a bouquet from the stands heals */
  readonly bouquetHeal: number;
}

export const NO_SET_RULES: SetRules = {
  goldBonus: 0, crowdBonus: 0, crowdStart: 0, moveDiscount: 0, regeneration: 0, dodgeStrike: 0, critTears: 0,
  steadfast: 0, crowdFury: 0, bouquetHeal: 1,
};

export interface SetBonus {
  /** what the game says about it */
  readonly text: string;
  readonly attributes?: Partial<Attributes>;
  readonly stats?: Partial<FighterStats>;
  readonly resistances?: Partial<Record<StatusKind, number>>;
  readonly rules?: Partial<SetRules>;
}

/** per set tier 1-10: the bonus of three pieces, then of five */
export const SET_BONUSES: Readonly<Record<number, readonly [three: SetBonus, five: SetBonus]>> = {
  1: [{ text: '+10% gold', rules: { goldBonus: 10 } },
    { text: 'the crowd starts 10 favour higher for the underdog', rules: { crowdStart: 10 } }],
  2: [{ text: '+1 Agility', attributes: { agility: 1 } },
    { text: 'steps cost 1 energy less', rules: { moveDiscount: 1 } }],
  3: [{ text: '+8 health', stats: { maxHealth: 8 } },
    { text: 'below half health, +1 health back every turn', rules: { regeneration: 1 } }],
  4: [{ text: '+5 evasion', stats: { evasionBonus: 5 } },
    { text: 'after a dodge, the next blow +15%', rules: { dodgeStrike: 15 } }],
  5: [{ text: '+1 Guard', attributes: { guard: 1 } },
    { text: '+8% block', stats: { blockChance: 8 } }],
  6: [{ text: '+2 armour', stats: { armour: 2 } },
    { text: 'tearing lasts half as long', resistances: { torn: 50 } }],
  7: [{ text: '+3% critical', stats: { criticalChance: 3 } },
    { text: 'a critical blow tears the opponent', rules: { critTears: 1 } }],
  8: [{ text: '+3 armour', stats: { armour: 3 } },
    { text: 'blows never knock you back', rules: { steadfast: 1 } }],
  9: [{ text: '+5% crowd favour', rules: { crowdBonus: 5 } },
    { text: '+6% damage while the crowd favour is 70 or more', rules: { crowdFury: 6 } }],
  10: [{ text: '+3 Charm, +10% crowd favour', attributes: { charm: 3 }, rules: { crowdBonus: 10 } },
    { text: 'bouquets from the stands heal twice as much', rules: { bouquetHeal: 2 } }],
};
