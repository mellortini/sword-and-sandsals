/**
 * Paper icons of the interface: one sheet, assets/ui/wood/icons.png, rendered by blender/wood_ui.py. ICONS repeats the
 * order of its cells (icons.test.ts compares the two). `icon('coin')` is markup for a span that takes 1.6em by default.
 */
import type { Attribute } from '../core/dialogue';
import './wood.css';

const COLS = 8;
export const ICONS = [
  'sword', 'axe', 'spear', 'hammer', 'trident', 'offhand', 'helmet', 'shoulders',
  'armor', 'shield', 'greaves', 'boots', 'home', 'book', 'map', 'bag',
  'menu', 'coin', 'buy', 'today', 'sell', 'exit', 'lock', 'energy',
  'weight', 'heart', 'target', 'crown', 'magic', 'mug', 'scroll', 'scrap',
  'pitch', 'oil', 'thread', 'bandage', 'left', 'right', 'star', 'trophy',
] as const;
export type IconName = (typeof ICONS)[number];

/** decoration only: the words beside it, or the button's label, say the same */
export function icon(name: IconName, cls = ''): string {
  const n = ICONS.indexOf(name);
  const x = ((n % COLS) / (COLS - 1)) * 100;
  const y = (Math.floor(n / COLS) / (ICONS.length / COLS - 1)) * 100;
  return `<span class="ic${cls ? ` ${cls}` : ''}" aria-hidden="true" style="background-position:${+x.toFixed(3)}% ${+y.toFixed(3)}%"></span>`;
}

/** a price with its coin; the word stays for screen readers */
export const goldHtml = (amount: number) => `${icon('coin')}${amount}<span class="ic-word"> gold</span>`;

export const ATTRIBUTE_ICONS: Readonly<Record<Attribute, IconName>> = {
  might: 'hammer', agility: 'boots', precision: 'target', guard: 'shield', vitality: 'heart', stamina: 'energy', charm: 'crown', arcana: 'magic',
};
