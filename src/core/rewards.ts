import { setPriceAtLevel } from '../data/equipment';
import { findChampionWeapon } from '../data/weaponLookup';
import type { Weapon } from '../data/weapons';
import { crowdGoldReward } from './crowd';
import { FORGE_MATERIALS, forgeFightLoot, readForgedItem } from './forge';
import type { ForgeMaterials } from './forge';
import { lootItemId, rollLoot } from './items';
import { awardExperience, fightExperience } from './progression';
import { nextRandom } from './rng';
import { updateSavedGame } from './save';
import type { SavedCharacter } from './save';
import type { CombatState } from './types';

export interface FightReward {
  readonly fightId: string;
  readonly gold: number;
  readonly experience: number;
  readonly weapon?: Weapon;
  readonly forgeMaterials?: ForgeMaterials;
  /** a piece of gear with rarity and affixes (#342): its item id, straight into the backpack */
  readonly loot?: string;
}

/** a won bout drops gear this often (#342, docs/BUILDY.md 7.1); a champion always drops it, Rare or better */
export const LOOT_CHANCE = 0.35;

/**
 * The gear a won bout drops, or undefined. Seeded by the bout's final RNG state and its id, so the same finished bout
 * always drops the same thing (a reload cannot reroll it) and two bouts that ended alike still differ.
 */
export function fightLoot(state: CombatState, fightId: string, champion: boolean): string | undefined {
  let seed = state.rngState >>> 0;
  for (const ch of fightId) seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619) >>> 0;
  const roll = nextRandom(seed);
  if (!champion && roll.value >= LOOT_CHANCE) return undefined;
  const level = Math.min(60, Math.max(1, Math.floor(state.fighters.player.level)));
  return lootItemId(rollLoot(roll.state, level, champion ? 'rare' : 'common').item);
}

/**
 * Gold for beating an opponent of `level`, before the crowd's bonus (#163). A flat part and a share that follows the
 * price of armour at that level (`setPriceAtLevel`), so a league's key gear (its top set and weapon) is paid for after
 * about half to two thirds of the wins it takes to level through the league, the Bronze one by its end.
 * Measured with tools/economy.ts (docs/BALANS.md, "Krzywa ekonomii"). Before #163 it was 15 + 5 × level.
 */
export function victoryGold(level: number): number {
  return Math.round(25 + 5 * level + 0.45 * setPriceAtLevel(level) ** 0.55);
}

export function getFightReward(state: CombatState, fightId: string, championPrizeId?: string): FightReward | undefined {
  if (state.winner === null || !fightId.trim()) return undefined;
  const { player, enemy } = state.fighters;
  const won = state.winner === 'player';
  const prizeId = championPrizeId ?? enemy.weapon?.id;
  const weapon = won ? findChampionWeapon(prizeId) : undefined;
  const loot = won ? fightLoot(state, fightId, !!championPrizeId && !!weapon) : undefined;
  return {
    fightId,
    // Beggar's Rags (#349): a little more for the underdog
    gold: Math.round(crowdGoldReward(won ? victoryGold(enemy.level) : 0, player.crowd) * (1 + (player.setRules?.goldBonus ?? 0) / 100)),
    experience: state.rewards?.experience ?? fightExperience(state.winner, player.level, enemy.level),
    weapon,
    ...(won && { forgeMaterials: forgeFightLoot(state) }),
    ...(loot && { loot }),
  };
}

/** True when the weapon (plain, forged or enchanted) is already in the gladiator's hands or backpack. */
export function ownsWeapon(character: SavedCharacter, id: string): boolean {
  return [character.hands?.weapon, character.hands?.offHand, ...character.inventory]
    .some((ownedId) => readForgedItem(ownedId).baseId === id);
}

/** Puts a prize taken on the reward scroll in the backpack; a weapon already owned changes nothing. */
export function takePrizeWeapon(character: SavedCharacter, id: string): SavedCharacter {
  return ownsWeapon(character, id) ? character : { ...character, inventory: [...character.inventory, id] };
}

export function applyFightReward(character: SavedCharacter, reward: FightReward, takeWeapon: boolean): SavedCharacter {
  const rewarded = character.rewardedFightIds ?? [];
  if (rewarded.includes(reward.fightId)) return character;

  const gold = character.gold + reward.gold;
  if (!Number.isSafeInteger(gold)) throw new RangeError('Gold would exceed the save limit.');
  const progress = awardExperience(character, reward.experience);
  const id = reward.weapon?.id;
  const taken = takeWeapon && id ? takePrizeWeapon(character, id).inventory : character.inventory;
  // dropped gear (#342) goes to the backpack; the scroll only shows it
  const inventory = reward.loot ? [...taken, reward.loot] : taken;
  const forgeMaterials = reward.forgeMaterials ? { ...reward.forgeMaterials } : undefined;
  if (forgeMaterials) {
    for (const material of FORGE_MATERIALS) {
      forgeMaterials[material] += character.forgeMaterials?.[material] ?? 0;
      if (!Number.isSafeInteger(forgeMaterials[material])) throw new RangeError('Forge materials would exceed the save limit.');
    }
  }
  return {
    ...character, ...progress, gold, inventory, rewardedFightIds: [...rewarded, reward.fightId],
    ...(forgeMaterials && { forgeMaterials }),
  };
}

export function claimFightReward(character: SavedCharacter, reward: FightReward, takeWeapon: boolean): Promise<SavedCharacter> {
  return updateSavedGame((stored) => {
    if (stored) {
      const recorded = stored.rewardedFightIds ?? [];
      const expected = character.rewardedFightIds ?? [];
      if (stored.name === character.name && recorded.includes(reward.fightId)) return stored;
      if (stored.name !== character.name || recorded.length !== expected.length || recorded.some((id, index) => id !== expected[index])) {
        throw new Error('The saved career has changed. Reload it before claiming another reward.');
      }
    }
    return applyFightReward(character, reward, takeWeapon);
  });
}
