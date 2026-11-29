/**
 * The beasts' clips (#60): the lion and the bear move on four legs, so they get their own keyframes on their own bones
 * (blender/beasts.py: torso, head, tail, the near legs `leg_f_*` / `leg_b_*` with `foot_f` / `foot_b`, the far legs
 * `leg_f2_*` / `leg_b2_*`). Same names, lengths, root motion and events as the gladiators' clips (src/anim/clips.ts),
 * so the fight presenter plays them unchanged: every clip name a gladiator has maps to the beast's nearest one.
 *
 * Bone angles are degrees, counter-clockwise: a positive leg angle swings the paw forward, a positive torso angle lifts
 * the head end. The diagonal pairs (near front + far hind, far front + near hind) step together.
 */
import { bake } from './clip';
import type { Baked, Clip } from './clip';
import type { Pose } from '../rig/PaperRig';
import { ALL_CLIPS } from './clips';

/** a pose for a walking phase: `s` from -1 to 1 swings one diagonal pair forward and the other back */
function gait(s: number, lift = 0): Pose {
  const a = 22 * s, b = -22 * s;
  return {
    leg_f_up: a, leg_f_lo: Math.min(0, -a) - lift, leg_b2_up: a, leg_b2_lo: Math.min(0, -a) - lift,
    leg_f2_up: b, leg_f2_lo: Math.min(0, -b) - lift, leg_b_up: b, leg_b_lo: Math.min(0, -b) - lift,
  };
}

const CROUCH: Pose = { torso: -4, head: -12, leg_f_up: 14, leg_f_lo: -26, leg_f2_up: 14, leg_f2_lo: -26, leg_b_up: 26, leg_b_lo: -44, leg_b2_up: 26, leg_b2_lo: -44, tail: -10 };
const STAND: Pose = { torso: 0, head: 0, tail: 0, ...gait(0) };

export const BEAST_CLIPS: Clip[] = [
  {
    name: 'idle', length: 60, loop: true,
    keys: [
      { f: 0, pose: { ...STAND, tail: -6 } },
      { f: 30, pose: { torso: 1.5, head: 3, tail: 8 } },
      { f: 60, pose: { torso: 0, head: 0, tail: -6 } },
    ],
  },
  {
    name: 'walk_fwd', length: 20,
    events: [{ f: 10, type: 'step' }, { f: 19, type: 'step' }],
    keys: [
      { f: 0, pose: { ...gait(-1) } },
      { f: 5, x: 0.4, pose: { ...gait(0, 18), torso: 1 } },
      { f: 10, x: 0.8, pose: { ...gait(1) } },
      { f: 15, x: 1.2, pose: { ...gait(0, 18), torso: 1 } },
      { f: 20, x: 1.6, pose: { ...gait(-1), torso: 0 } },
    ],
  },
  {
    name: 'walk_back', length: 20,
    events: [{ f: 10, type: 'step' }, { f: 19, type: 'step' }],
    keys: [
      { f: 0, pose: { ...gait(1) } },
      { f: 5, x: -0.4, pose: { ...gait(0, 18), head: -6 } },
      { f: 10, x: -0.8, pose: { ...gait(-1) } },
      { f: 15, x: -1.2, pose: { ...gait(0, 18), head: -6 } },
      { f: 20, x: -1.6, pose: { ...gait(1), head: 0 } },
    ],
  },
  {
    // a bound: crouch, spring, fly with the legs stretched, land
    name: 'jump', length: 24,
    events: [{ f: 16, type: 'land' }],
    keys: [
      { f: 0, pose: { ...STAND } },
      { f: 4, pose: { ...CROUCH } },
      { f: 8, x: 1.2, y: 1.8, air: true, pose: { torso: 10, head: 6, leg_f_up: 60, leg_f_lo: -10, leg_f2_up: 55, leg_f2_lo: -10, leg_b_up: -50, leg_b_lo: 10, leg_b2_up: -45, leg_b2_lo: 10, tail: 20 } },
      { f: 12, x: 2.8, y: 2.2, air: true, pose: { torso: 0 } },
      { f: 16, x: 4.0, pose: { ...CROUCH, head: -4 } },
      { f: 24, x: 4.0, pose: { ...STAND } },
    ],
  },
  {
    name: 'charge', length: 36,
    events: [{ f: 2, type: 'swing' }, { f: 14, type: 'hit' }, { f: 15, type: 'impact' }],
    keys: [
      { f: 0, pose: { ...CROUCH } },
      { f: 4, x: 1.0, pose: { ...gait(1, 20), torso: -6, head: -8, tail: 25 } },
      { f: 8, x: 2.4, pose: { ...gait(-1, 20) } },
      { f: 12, x: 3.8, pose: { ...gait(1, 20) } },
      { f: 14, x: 5.0, y: 0.6, air: true, pose: { torso: 14, head: -16, leg_f_up: 75, leg_f_lo: -20, leg_f2_up: 70, leg_f2_lo: -20, leg_b_up: -40, leg_b2_up: -35 } },
      { f: 18, x: 5.3, pose: { ...CROUCH } },
      { f: 36, x: 5.3, pose: { ...STAND } },
    ],
  },
  {
    // a swipe of the near forepaw
    name: 'attack_quick', length: 14,
    events: [{ f: 5, type: 'hit' }],
    keys: [
      { f: 0, pose: { ...STAND } },
      { f: 3, x: 0.3, pose: { torso: 8, head: 6, leg_f_up: 95, leg_f_lo: -50, leg_b_up: -8, leg_b2_up: -8 } },
      { f: 5, x: 0.42, ease: 'out', pose: { torso: -2, leg_f_up: 50, leg_f_lo: 10 } },
      { f: 9, x: 0.3, pose: { torso: 0, leg_f_up: 30, leg_f_lo: -10 } },
      { f: 14, x: 0, pose: { ...STAND } },
    ],
  },
  {
    // a lunge and a bite
    name: 'attack_normal', length: 16,
    events: [{ f: 5, type: 'hit' }],
    keys: [
      { f: 0, pose: { ...CROUCH } },
      { f: 4, x: 0.9, ease: 'out', pose: { torso: 6, head: -22, leg_f_up: 45, leg_f_lo: -10, leg_f2_up: 40, leg_f2_lo: -10, leg_b_up: -30, leg_b_lo: 0, leg_b2_up: -26, leg_b2_lo: 0, tail: 18 } },
      { f: 10, x: 0.95, pose: { head: -14 } },
      { f: 13, x: 0.3, pose: { ...CROUCH } },
      { f: 16, x: 0, pose: { ...STAND } },
    ],
  },
  {
    // rear up and come down with both forepaws
    name: 'attack_power', length: 26,
    events: [{ f: 5, type: 'swing' }, { f: 9, type: 'hit' }],
    keys: [
      { f: 0, pose: { ...STAND } },
      { f: 5, x: 0.4, pose: { pelvis: 28, torso: 6, head: 14, leg_f_up: 70, leg_f_lo: -60, leg_f2_up: 80, leg_f2_lo: -60, leg_b_up: -28, leg_b_lo: 10, leg_b2_up: -24, leg_b2_lo: 10, tail: -14 } },
      { f: 9, x: 1.0, ease: 'in', pose: { pelvis: -4, torso: -8, head: -18, leg_f_up: 40, leg_f_lo: 0, leg_f2_up: 45, leg_f2_lo: 0, leg_b_up: -10, leg_b2_up: -10 } },
      { f: 18, x: 0.8, pose: { pelvis: 0, ...CROUCH } },
      { f: 26, x: 0, pose: { ...STAND } },
    ],
  },
  {
    name: 'block', length: 18,
    events: [{ f: 2, type: 'block' }],
    keys: [
      { f: 0, pose: { ...STAND } },
      { f: 3, x: -0.3, pose: { ...CROUCH, head: -20 } },
      { f: 12, x: -0.3, pose: { ...CROUCH, head: -16 } },
      { f: 18, x: 0, pose: { ...STAND } },
    ],
  },
  {
    name: 'guard_up', length: 8,
    events: [{ f: 2, type: 'block' }],
    keys: [{ f: 0, pose: { ...STAND } }, { f: 8, x: -0.3, pose: { ...CROUCH } }],
  },
  {
    name: 'guard', length: 48, loop: true,
    keys: [{ f: 0, x: -0.3, pose: { ...CROUCH } }, { f: 24, x: -0.3, pose: { ...CROUCH, torso: -2, tail: -4 } }, { f: 48, x: -0.3, pose: { ...CROUCH } }],
  },
  {
    name: 'hit', length: 16,
    events: [{ f: 1, type: 'struck' }],
    keys: [
      { f: 0, pose: { ...STAND } },
      { f: 3, x: -0.5, pose: { torso: 10, head: 18, leg_f_up: -14, leg_f2_up: -14, tail: 20 } },
      { f: 16, x: 0, pose: { ...STAND } },
    ],
  },
  {
    name: 'dodge', length: 12,
    keys: [{ f: 0, pose: { ...STAND } }, { f: 4, x: -0.82, pose: { ...CROUCH, torso: 6 } }, { f: 12, x: 0, pose: { ...STAND } }],
  },
  {
    name: 'knockback', length: 30,
    events: [{ f: 1, type: 'struck' }],
    keys: [
      { f: 0, pose: { ...STAND } },
      { f: 6, x: -1.4, y: 0.6, air: true, pose: { torso: 16, head: 20, leg_f_up: -30, leg_f2_up: -30, leg_b_up: 20, leg_b2_up: 20 } },
      { f: 14, x: -2.0, pose: { ...CROUCH } },
      { f: 30, x: -2.0, pose: { ...STAND } },
    ],
  },
  {
    // a roar: head up, tail lashing
    name: 'taunt', length: 44,
    keys: [
      { f: 0, pose: { ...STAND } },
      { f: 8, pose: { torso: 6, head: 26, tail: 30 } },
      { f: 16, pose: { head: 32, tail: -10 } },
      { f: 24, pose: { head: 28, tail: 30 } },
      { f: 32, pose: { head: 30, tail: -10 } },
      { f: 44, pose: { ...STAND } },
    ],
  },
  {
    // sits back and pants
    name: 'rest', length: 48,
    keys: [
      { f: 0, pose: { ...STAND } },
      { f: 10, pose: { pelvis: 10, torso: 4, head: -6, leg_b_up: 40, leg_b_lo: -70, leg_b2_up: 40, leg_b2_lo: -70 } },
      { f: 24, pose: { head: -2 } },
      { f: 36, pose: { head: -6 } },
      { f: 48, pose: { ...STAND, pelvis: 0 } },
    ],
  },
  {
    // the legs give, it rolls onto its side and stays
    name: 'death', length: 40, hold: true,
    events: [{ f: 1, type: 'struck' }, { f: 24, type: 'impact' }],
    keys: [
      { f: 0, pose: { ...STAND } },
      { f: 6, x: -0.6, pose: { torso: 8, head: 22, ...gait(0, 30) } },
      { f: 16, x: -1.2, pose: { ...CROUCH, head: -30, leg_f_up: 40, leg_f_lo: -80, leg_f2_up: 40, leg_f2_lo: -80, leg_b_up: 50, leg_b_lo: -90, leg_b2_up: 50, leg_b2_lo: -90 } },
      { f: 24, x: -1.5, y: -1.2, air: true, pose: { pelvis: -8, head: -40, tail: -30 } },
      { f: 40, x: -1.5, y: -1.3, air: true, pose: { head: -44 } },
    ],
  },
  {
    name: 'victory', length: 12, hold: true,
    keys: [{ f: 0, pose: { ...STAND } }, { f: 12, pose: { torso: 6, head: 30, tail: 26 } }],
  },
];

/** the beast clip a gladiator's clip name falls back to (weapon variants, finishers, held walks and dodges) */
export function beastClipFor(name: string): string {
  const base = name.split('@')[0];
  if (BEAST_CLIPS.some((c) => c.name === base)) return base;
  if (base.startsWith('walk_back')) return 'walk_back';
  if (base.startsWith('walk')) return 'walk_fwd';
  if (base.startsWith('dodge')) return 'dodge';
  if (base.startsWith('attack')) return 'attack_normal';
  if (base.startsWith('guard')) return 'guard';
  if (base.startsWith('finish') || base.startsWith('death')) return 'death';
  return 'idle';
}

/** baked clips for a beast puppet, under every name a gladiator's Animator could be asked for */
export function bakeBeastClips(stance: Pose): Record<string, Baked> {
  const own: Record<string, Baked> = {};
  for (const c of BEAST_CLIPS) own[c.name] = bake(c, stance);
  const all: Record<string, Baked> = { ...own };
  for (const c of ALL_CLIPS) {
    const base = c.name.split('@')[0];
    if (!all[base]) all[base] = { ...own[beastClipFor(base)], name: base };
  }
  return all;
}
