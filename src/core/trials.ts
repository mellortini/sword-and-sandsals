/**
 * The Masters' trials (#296, docs/SCENARIUSZ.md 3 and 5.7): a bout, or a run of bouts, under a special rule. The Book of
 * Duels must reach the Master's threshold first (`BOOK_THRESHOLDS`, #293); a trial won teaches the Master's technique
 * (#295) through its story flag.
 *
 * The rules are carried by the fighter who takes the trial (`FighterSetup.trialRules`); `core/combat.ts` applies them:
 * - `no_retreat` (Old Hask): no step back, and no Sand Veil, which steps back too.
 * - `no_healing` (Sefa): no healing in the bout (tonics, staples, the crowd's bouquet), and the health left after one
 *   bout of the run is the health the next one starts with.
 * - `sandstorm` (Sefa): sand in the air: every blow, by either fighter, lands less often.
 * - `own_fire` (the Kindler): a burning blade: each blow that lands sets the opponent on fire, and burns its bearer too.
 *
 * Brann the Anvil's trial is the Flooded Mines (#307): a dungeon, not a bout. The dungeon calls `winTrial` when the ore
 * is brought back. Pure functions; the scenes keep a `TrialRun` while the trial lasts.
 */
import { bookOpens } from './duelBook';
import type { SavedCharacter } from './save';
import { flagOf, setFlag } from './story';
import type { StoryState } from './story';
import { techniqueFlag } from './techniques';
import type { TechniqueId } from './techniques';
import type { Attributes } from './types';

export const TRIAL_RULES = ['no_retreat', 'no_healing', 'sandstorm', 'own_fire'] as const;
export type TrialRule = (typeof TRIAL_RULES)[number];

/** percentage points off every blow in a sandstorm, both fighters' */
export const SANDSTORM_PENALTY = 15;

export const TRIAL_RULE_TEXT: Readonly<Record<TrialRule, { readonly name: string; readonly text: string }>> = {
  no_retreat: { name: 'No Retreat', text: 'You may not step back.' },
  no_healing: { name: 'No Healing', text: 'No draughts, no bandages, no stitches, no bouquets. Your wounds go with you to the next bout.' },
  sandstorm: { name: 'Sandstorm', text: `Every blow lands ${SANDSTORM_PENALTY}% less often, yours and theirs.` },
  own_fire: { name: 'Burning Blade', text: 'Each blow you land sets your opponent alight, and you with it.' },
};

/** a Master's trial: the rules of its bouts, or the dungeon it is crossed in */
export interface Trial {
  /** the Master's id (`data/masters.ts`) */
  readonly master: string;
  readonly technique: TechniqueId;
  /** the `BOOK_THRESHOLDS` id the Book of Duels must open */
  readonly gate: string;
  readonly rules: readonly TrialRule[];
  /** bouts to win in a row; 0 for a trial crossed in a dungeon */
  readonly bouts: number;
  readonly dungeon?: string;
}

export const isTrialRule = (value: unknown): value is TrialRule =>
  typeof value === 'string' && (TRIAL_RULES as readonly string[]).includes(value);

/** the flag of a trial won (the technique's own flag is set with it) */
export const trialWonFlag = (master: string) => `trial.${master}.won`;
/** the flag of a Master killed before the trial (the Grey Hand, act 2): no trial, no technique */
export const masterDeadFlag = (master: string) => `master.${master}.dead`;

export type TrialStatus = 'won' | 'dead' | 'closed' | 'open';

/** where the hero stands with a trial: won, gone with its Master, not yet opened by the book, or open */
export function trialStatus(character: Pick<SavedCharacter, 'leagueWins' | 'duelBook' | 'story'>, story: StoryState, trial: Trial): TrialStatus {
  if (flagOf(story, trialWonFlag(trial.master)) === true) return 'won';
  if (flagOf(story, masterDeadFlag(trial.master)) === true) return 'dead';
  return bookOpens(character, trial.gate) ? 'open' : 'closed';
}

/** the trial won: the Master teaches the technique */
export function winTrial(story: StoryState, trial: Trial): StoryState {
  return setFlag(setFlag(story, trialWonFlag(trial.master)), techniqueFlag(trial.technique));
}

/** a trial of bouts while it lasts: which bout is next and the health carried into it (`no_healing`) */
export interface TrialRun {
  readonly master: string;
  /** bouts won so far */
  readonly won: number;
  /** the health the next bout starts with; undefined = full */
  readonly health?: number;
}

export function startTrial(trial: Trial): TrialRun {
  if (trial.bouts < 1) throw new RangeError('This trial is crossed in a dungeon, not fought in bouts.');
  return { master: trial.master, won: 0 };
}

export type TrialStep =
  | { readonly outcome: 'next'; readonly run: TrialRun }
  | { readonly outcome: 'won' }
  | { readonly outcome: 'lost' };

/**
 * After a bout of the trial: a loss ends it (it can be tried again from the start); the last win completes it; any
 * other win leads to the next bout, with the health left when the rules allow no healing.
 */
export function afterTrialBout(trial: Trial, run: TrialRun, won: boolean, healthLeft: number): TrialStep {
  if (!won) return { outcome: 'lost' };
  const wins = run.won + 1;
  if (wins >= trial.bouts) return { outcome: 'won' };
  const carry = trial.rules.includes('no_healing') ? Math.max(1, Math.round(healthLeft)) : undefined;
  return { outcome: 'next', run: { master: run.master, won: wins, ...(carry !== undefined && { health: carry }) } };
}

/** attribute points a gladiator has at a level: 8 × 5 to start, 5 more each level (`core/progression.ts`) */
const attributeTotal = (level: number) => 40 + 5 * (Math.max(1, Math.floor(level)) - 1);

/**
 * A trial's opponent at the hero's level: the Master's shape of attributes (`data/masters.ts`), grown to the points a
 * gladiator of that level has, times `edge` (a Master is a little stronger than the hero, a run's fighters weaker).
 * Largest remainders keep the total exact.
 */
export function trialOpponentAttributes(shape: Readonly<Attributes>, level: number, edge = 1): Attributes {
  const keys = Object.keys(shape) as (keyof Attributes)[];
  const sum = keys.reduce((s, k) => s + shape[k], 0);
  const total = Math.round(attributeTotal(level) * edge);
  const raw = keys.map((k) => (shape[k] / sum) * total);
  const out = Object.fromEntries(keys.map((k, i) => [k, Math.floor(raw[i])])) as unknown as Attributes;
  let left = total - keys.reduce((s, k) => s + out[k], 0);
  for (const i of keys.map((_, i) => i).sort((a, b) => (raw[b] % 1) - (raw[a] % 1))) {
    if (left-- <= 0) break;
    out[keys[i]] += 1;
  }
  return out;
}
