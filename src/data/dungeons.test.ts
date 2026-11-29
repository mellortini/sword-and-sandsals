import { describe, expect, it } from 'vitest';
import { DUNGEONS } from './dungeons';

const pictures = Object.keys(import.meta.glob('../../assets/bg/*.jpg')).map((p) => p.replace('../../assets/', ''));

describe('dungeon backgrounds (#309, #388)', () => {
  it('every dungeon has a picture that exists', () => {
    for (const d of DUNGEONS) {
      expect(d.picture, d.id).toBeTruthy();
      expect(pictures, d.id).toContain(d.picture);
    }
  });
});
