/**
 * The game's languages (#78): English (the game's own) and Polish. `t(key, values)` gives a text in the chosen
 * language, falling back to English for a key the language lacks; `{name}` in a text is filled from `values`.
 * The choice lives in this browser (`folded-glory.lang`); changing it reloads the game, so texts may be read once.
 */
import { EN } from './en';
import type { TextKey } from './en';
import { PL } from './pl';

export type { TextKey } from './en';
export type Lang = 'en' | 'pl';
export const LANGS: readonly { readonly id: Lang; readonly name: string }[] = [
  { id: 'en', name: 'English' },
  { id: 'pl', name: 'Polski' },
];
const DICTS: Readonly<Record<Lang, Partial<Record<TextKey, string>>>> = { en: EN, pl: PL };
const KEY = 'folded-glory.lang';

const stored = (): string | null => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};

/** the chosen language; English (the game's own) until another is chosen in the settings */
export function language(): Lang {
  const choice = stored();
  return choice === 'pl' ? 'pl' : 'en';
}

export function setLanguage(lang: Lang) {
  try {
    localStorage.setItem(KEY, lang);
  } catch {
    // a browser without storage keeps the default
  }
}

/** a text in `lang` (the chosen language by default), with `{name}` values filled in */
export function t(key: TextKey, values: Readonly<Record<string, string | number>> = {}, lang: Lang = language()): string {
  const text = DICTS[lang][key] ?? EN[key];
  return text.replace(/\{(\w+)\}/g, (all, name: string) => (name in values ? String(values[name]) : all));
}
