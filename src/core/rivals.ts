/**
 * The attribute points of a ladder fighter (#379): the same combat pool a hero of its level has (30 base, 10 at creation,
 * 5 a level; `core/progression.ts`) times the bout's `edge`, spread in the proportions of the fighter's own shape.
 * Charm and Arcana stay as written.
 */
import { DEFAULT_ATTRIBUTES } from './attributes';
import type { Attributes } from './types';

export const RIVAL_COMBAT = ['might', 'agility', 'guard', 'precision', 'vitality', 'stamina'] as const;

export const heroCombatPoints = (level: number) => 40 + 5 * (Math.max(1, Math.floor(level)) - 1);

/** `minMight` is what the fighter's weapon asks for: Might never drops below it. Largest remainders keep the total. */
export function rivalAttributes(shape: Partial<Attributes>, level: number, edge: number, minMight = 0): Attributes {
  const out: Attributes = { ...DEFAULT_ATTRIBUTES, ...shape };
  const total = Math.round(heroCombatPoints(level) * edge);
  const sum = RIVAL_COMBAT.reduce((s, k) => s + out[k], 0);
  const raw = Object.fromEntries(RIVAL_COMBAT.map((k) => [k, (out[k] / sum) * total]));
  let left = total;
  for (const k of RIVAL_COMBAT) left -= out[k] = Math.floor(raw[k]);
  for (const k of [...RIVAL_COMBAT].sort((a, b) => (raw[b] % 1) - (raw[a] % 1))) {
    if (left-- <= 0) break;
    out[k] += 1;
  }
  out.might = Math.max(out.might, minMight);
  return out;
}
