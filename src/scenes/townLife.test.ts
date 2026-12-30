import { describe, expect, it } from 'vitest';
import town from '../../assets/bg/town.json';
import { BUILDINGS } from '../ui/town';
import { LANES, strollAt } from './townLife';

describe('strolling townsfolk', () => {
  const path = { x0: 100, x1: 300, speed: 50, pause: 2 };
  it('walks to the far end, rests, turns and comes back', () => {
    expect(strollAt(path, 0)).toMatchObject({ x: 100, face: 1, moving: true });
    expect(strollAt(path, 2)).toMatchObject({ x: 200, moving: true });
    expect(strollAt(path, 4.2)).toMatchObject({ x: 300, moving: false });
    expect(strollAt(path, 5.9).face).toBeCloseTo(-1);
    expect(strollAt(path, 8)).toMatchObject({ x: 200, face: -1, moving: true });
    expect(strollAt(path, 12)).toMatchObject({ x: 100, face: 1 });
  });
  it('never jumps', () => {
    for (let t = 0; t < 24; t += 0.05) expect(Math.abs(strollAt(path, t + 0.05).x - strollAt(path, t).x)).toBeLessThan(2.6);
  });
  it('stays clear of the player on the road', () => {
    for (const l of LANES.square) expect(l.x1 < 780 || l.x0 > 1140).toBe(true);
  });
});

describe('town.json', () => {
  it('has a picture for every walker and a layer for every flag', () => {
    const folk = town.folk.map((f) => f.id);
    for (const l of [...LANES.quay, ...LANES.square]) expect(folk).toContain(l.id);
    const layers = ['ship', ...town.buildings.map((b) => b.id)];
    for (const f of town.flags) {
      expect(layers).toContain(f.layer);
      expect((town.flagSprites as Record<string, unknown>)[f.image]).toBeDefined();
    }
  });
  it('draws only buildings the town can open, and every one that stands in it', () => {
    const drawn = town.buildings.map((b) => b.id);
    const known = BUILDINGS.map((b) => b.id as string);
    for (const id of drawn) expect(known).toContain(id);
    expect(drawn).toHaveLength(12);
  });
});
