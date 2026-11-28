/**
 * Intelligence on a rival (#306, docs/SCENARIUSZ.md 5.5): a successful scouting mission (#305) sets the story flag
 * `intel.next`; the hero's next league bout uses it up. In that bout the hero lands blows `SCOUT_BONUS` points more often
 * (`FighterSetup.intel`, shown on the action buttons), the rival's style, weapon and weak spot are known before the bout,
 * and in the first turn the HUD shows what the rival means to do. A win after scouting is a challenge in the Book.
 */
import { chooseAction } from './ai';
import type { AiProfile } from './ai';
import { HIT_ZONES } from './hitZones';
import type { HitZone } from './hitZones';
import type { SavedCharacter } from './save';
import { flagOf, setFlag, storyOf } from './story';
import type { StoryState } from './story';
import { TECHNIQUE_RULES, isTechnique } from './techniques';
import type { CombatAction, CombatState, Fighter } from './types';

/** percentage points the hero's blows gain against a scouted rival */
export const SCOUT_BONUS = 5;
export const INTEL_FLAG = 'intel.next';

/** has a scout brought news for the next league bout? */
export const hasIntel = (character: Pick<SavedCharacter, 'story'>) => flagOf(storyOf(character), INTEL_FLAG) === true;

/** the news is spent on the bout it was for */
export const spendIntel = (story: StoryState): StoryState => (flagOf(story, INTEL_FLAG) === true ? setFlag(story, INTEL_FLAG, false) : story);

export interface ScoutReport {
  readonly style: string;
  readonly weapon: string;
  /** the zone with the least armour */
  readonly weakness: HitZone;
}

/** what the scout saw: the rival's style, weapon and the least armoured zone */
export function scoutReport(rival: Pick<Fighter, 'armourByZone' | 'weapon'>, profile: AiProfile): ScoutReport {
  const weakness = [...HIT_ZONES].sort((a, b) => rival.armourByZone[a] - rival.armourByZone[b])[0];
  const style = profile === 'aggressor' ? 'presses hard' : profile === 'defender' ? 'waits and counters' : 'a beast';
  return { style, weapon: rival.weapon?.family ?? 'bare hands', weakness };
}

const INTENT: Partial<Record<CombatAction, string>> = {
  quick: 'a quick blow', normal: 'a blow', power: 'a heavy blow', charge: 'a charge', step_forward: 'to close in',
  step_back: 'to back off', jump: 'a leap', block: 'to guard', rest: 'to catch breath', taunt: 'to taunt', net: 'the net',
};

/** the words for an intended action: "a heavy blow", "to guard" */
export const intentText = (action: CombatAction) => (isTechnique(action) ? TECHNIQUE_RULES[action].name : INTENT[action] ?? 'something');

/**
 * What the rival means to do on its first turn, as its AI would decide it now: the enemy picker's own random state
 * (`rngState`), on the state as the hero's first turn starts. The hero's move may still change its mind.
 */
export function rivalIntent(state: CombatState, profile: AiProfile, rngState: number): CombatAction {
  return chooseAction({ ...state, active: 'enemy' }, profile, rngState).action;
}
