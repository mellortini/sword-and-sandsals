/**
 * What moves in the port besides the light: the moored ship rocks, flags wave, gulls glide over the harbour, the water
 * glitters and townsfolk stroll along the quay and across the square. Sprites come from blender/town.py (town.json);
 * TownBackdrop puts each piece at its depth and calls `update` once a frame.
 */
import { Container, Graphics, MeshRope, Point, Sprite, Texture } from 'pixi.js';

/** a sprite placed by a point of its own, as a fraction of its size */
export interface Anchored { image: string; w: number; h: number; ax: number; ay: number }
export interface FlagSpot { layer: string; image: string; x: number; y: number; s: number }
export interface Walker { id: string; size: number; hip: number; body: Anchored; leg: Anchored }
export interface Moving { root: Container; update(t: number): void }

export interface Stroll { x0: number; x1: number; speed: number; pause: number }

const TURN = 0.35;

/**
 * Where somebody walking to and fro is after `t` seconds: `walked` px so far drives the legs, `face` runs from 1 (right)
 * to -1 (left) through a quick paper-thin turn in the middle of each rest.
 */
export function strollAt({ x0, x1, speed, pause }: Stroll, t: number): { x: number; walked: number; face: number; moving: boolean } {
  const len = x1 - x0;
  const leg = len / speed + pause;
  const n = Math.floor(t / leg);
  const u = t - n * leg;
  const walked = Math.min(len, u * speed);
  const right = n % 2 === 0;
  const dir = right ? 1 : -1;
  const resting = u - len / speed;
  const turn = Math.min(1, Math.max(0, (resting - pause / 2) / TURN + 0.5));
  return { x: right ? x0 + walked : x1 - walked, walked: n * len + walked, face: dir * Math.cos(Math.PI * turn), moving: resting < 0 };
}

/** who walks where: the quay (behind the shops) and the square (in front of them), clear of the fountain and the road */
export const LANES = {
  quay: [
    { id: 'sailor', feet: 758, scale: 0.6, x0: 560, x1: 1160, speed: 34, pause: 5, start: 6 },
    { id: 'monk', feet: 760, scale: 0.6, x0: 40, x1: 520, speed: 21, pause: 7, start: 12 },
    { id: 'guard', feet: 756, scale: 0.6, x0: 1560, x1: 1800, speed: 26, pause: 6, start: 3 },
    { id: 'boy', feet: 761, scale: 0.6, x0: 700, x1: 1260, speed: 62, pause: 3, start: 15 },
  ],
  square: [
    { id: 'fishwife', feet: 1040, scale: 0.92, x0: 50, x1: 690, speed: 36, pause: 6, start: 9 },
    { id: 'merchant', feet: 1042, scale: 0.92, x0: 1240, x1: 1860, speed: 30, pause: 8, start: 4 },
  ],
} as const;

type Lane = (typeof LANES)[keyof typeof LANES][number];

/** a paper walker: two copies of one leg swinging from the hip behind the body */
export function walkerOn(lane: Lane, w: Walker, tex: (image: string) => Texture, shadow: Texture): Moving {
  const root = new Container();
  const s = lane.scale * w.size;
  const ground = new Sprite(shadow);
  ground.anchor.set(0.5);
  ground.width = 70;
  ground.height = 15;
  const figure = new Container();
  const legs = [0, 1].map(() => {
    const leg = new Sprite(tex(w.leg.image));
    leg.anchor.set(w.leg.ax, w.leg.ay);
    leg.y = -w.hip;
    return leg;
  });
  legs[0].tint = 0xc8c0bc;
  const body = new Sprite(tex(w.body.image));
  body.anchor.set(w.body.ax, w.body.ay);
  figure.addChild(...legs, body);
  root.addChild(ground, figure);
  root.scale.set(s);
  const stride = 46 * s;
  return {
    root,
    update(t) {
      const at = strollAt(lane, t + lane.start);
      const phase = (at.walked / stride) * Math.PI;
      const swing = at.moving ? Math.sin(phase) : 0;
      root.position.set(at.x, lane.feet);
      figure.scale.x = at.face;
      legs[0].rotation = 0.38 * swing;
      legs[1].rotation = -0.38 * swing;
      // the body rises as the feet pass, and rocks a little; standing, it only breathes
      figure.y = at.moving ? -3.5 * (1 - Math.abs(swing)) : 0;
      body.rotation = at.moving ? 0.025 * Math.sin(phase) : 0.008 * Math.sin(t * 1.6 + lane.start);
    },
  };
}

/** a cloth on its pole: a rope mesh held at the hoist, the wave growing towards the free end */
export function wavingFlag(f: FlagSpot, m: Anchored, texture: Texture): Moving {
  const n = 9;
  const points = Array.from({ length: n }, (_, i) => new Point((i / (n - 1)) * m.w, 0));
  const root = new Container();
  root.position.set(f.x, f.y);
  root.scale.set(f.s);
  const cloth = new MeshRope({ texture, points });
  cloth.x = -m.ax * m.w;
  root.addChild(cloth);
  const ph = f.x * 0.031;
  return {
    root,
    update(t) {
      const gust = 0.75 + 0.25 * Math.sin(t * 0.7 + ph);
      points.forEach((p, i) => {
        const k = i / (n - 1);
        p.x = k * m.w * (1 - 0.05 * gust);
        p.y = 5 * k * gust * Math.sin(t * 4.2 - i * 0.85 + ph);
      });
    },
  };
}

/** the moored ship rocks slowly about its waterline, with its own flag */
export function rockingShip(sprite: Sprite, px: number, py: number, flags: Moving[]): Moving {
  const root = new Container();
  root.pivot.set(px, py);
  root.position.set(px, py);
  root.addChild(sprite, ...flags.map((f) => f.root));
  return {
    root,
    update(t) {
      root.rotation = 0.009 * Math.sin(t * 0.8) + 0.004 * Math.sin(t * 1.33 + 1);
      root.y = py + 2.2 * Math.sin(t * 0.95 + 0.6);
      for (const f of flags) f.update(t);
    },
  };
}

/** gulls gliding across the harbour sky, a few wing beats now and then */
export function gulls(m: Anchored, texture: Texture, width: number): Moving {
  const root = new Container();
  const birds = [
    { y: 232, s: 0.72, v: 26, off: 640 }, { y: 268, s: 0.55, v: 20, off: 1080 },
    { y: 196, s: 0.6, v: -23, off: 980 }, { y: 312, s: 0.42, v: -16, off: 720 },
  ].map((b) => {
    const s = new Sprite(texture);
    s.anchor.set(m.ax, m.ay);
    root.addChild(s);
    return { ...b, sprite: s };
  });
  return {
    root,
    update(t) {
      const span = width + 160;
      birds.forEach((b, i) => {
        b.sprite.x = ((((b.off + b.v * t) % span) + span) % span) - 80;
        b.sprite.y = b.y + 16 * Math.sin(t * 0.35 + i * 2);
        const beating = Math.max(0, Math.sin(t * 0.6 + i * 1.7));
        b.sprite.scale.set(b.s, b.s * (1 - 0.75 * beating * (0.5 + 0.5 * Math.sin(t * 9 + i))));
        b.sprite.rotation = 0.06 * Math.cos(t * 0.35 + i * 2) * Math.sign(b.v);
      });
    },
  };
}

/** short glints sliding on the open water between the headlands */
export function glints(): Moving {
  const g = new Graphics();
  const spots = Array.from({ length: 16 }, (_, i) => {
    const d = i / 15;
    return { x: 670 + ((i * 173) % 400), y: 452 + 172 * d, r: 7 + 11 * d, ph: i * 1.9 };
  });
  return {
    root: g,
    update(t) {
      g.clear();
      for (const p of spots) {
        const a = Math.sin(t * 0.8 + p.ph);
        if (a > 0) g.ellipse(p.x + 9 * Math.sin(t * 0.3 + p.ph), p.y, p.r * (0.5 + 0.5 * a), 1.5).fill({ color: 0xeef7f5, alpha: 0.65 * a });
      }
    },
  };
}
