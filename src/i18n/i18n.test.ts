import { describe, expect, it } from 'vitest';
import { EN } from './en';
import type { TextKey } from './en';
import { PL } from './pl';
import { t } from './index';

const holes = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe('the game in English and Polish (#78)', () => {
  it('has every English text in Polish, with the same values to fill', () => {
    for (const key of Object.keys(EN) as TextKey[]) {
      expect(PL[key], key).toBeDefined();
      expect(holes(PL[key]!), key).toEqual(holes(EN[key]));
    }
    for (const key of Object.keys(PL)) expect(EN, key).toHaveProperty([key]);
  });

  it('fills values and falls back to English', () => {
    expect(t('title.continueNote', { name: 'Blank', level: 3 }, 'en')).toBe('Blank · level 3');
    expect(t('title.continueNote', { name: 'Blank', level: 3 }, 'pl')).toBe('Blank · poziom 3');
    expect(t('hud.health', {}, 'pl')).toBe('ZDROWIE');
    expect(t('title.continueNote', {}, 'en')).toBe('{name} · level {level}');
  });
});
