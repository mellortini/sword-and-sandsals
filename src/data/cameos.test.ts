import { describe, expect, it } from 'vitest';
import { HERALD_KNOWS, heraldName } from './cameos';

describe('the creators’ cameos (#311)', () => {
  it('the herald gets the name wrong until the hero is famous, the same way for the same bout count', () => {
    for (let bouts = 0; bouts < 8; bouts++) {
      const called = heraldName('Mateus', 0, bouts);
      expect(called).not.toBe('Mateus');
      expect(heraldName('Mateus', 0, bouts)).toBe(called);
    }
    expect(heraldName('Mateus', HERALD_KNOWS, 3)).toBe('Mateus');
    expect(heraldName('Al', 0, 1)).toBe('Al');
  });
});
