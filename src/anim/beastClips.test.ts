import { describe, expect, it } from 'vitest';
import { ALL_CLIPS } from './clips';
import { BEAST_CLIPS, bakeBeastClips, beastClipFor } from './beastClips';
import type { KitJson } from '../rig/PaperRig';

const kits = import.meta.glob<KitJson>('../../assets/chars/{beasts/*,kit}/kit.json', { eager: true, import: 'default' });
const kitOf = (name: string): KitJson => kits[`../../assets/chars/beasts/${name}/kit.json`];
const human: KitJson = kits['../../assets/chars/kit/kit.json'];

describe('the beasts’ puppets (#60)', () => {
  it('have a clip under every name a gladiator’s Animator may be asked for, with the same events', () => {
    for (const beast of ['lion', 'bear']) {
      const kit = kitOf(beast);
      const clips = bakeBeastClips(kit.pose_test);
      for (const c of ALL_CLIPS) expect(clips[c.name.split('@')[0]], c.name).toBeTruthy();
      // the attacks land, the walks step, death hits the sand
      const events = (n: string) => clips[n].events?.map((e) => e.type) ?? [];
      for (const n of ['attack_quick', 'attack_normal', 'attack_power', 'charge']) expect(events(n)).toContain('hit');
      expect(events('walk_fwd')).toContain('step');
      expect(events('death')).toContain('impact');
      expect(clips.idle.loop).toBe(true);
      expect(clips.death.hold).toBe(true);
    }
  });

  it('move the same distances as a gladiator, so the core’s positions hold', () => {
    const last = (name: string) => BEAST_CLIPS.find((c) => c.name === name)!.keys.at(-1)!.x;
    expect(last('walk_fwd')).toBe(1.6);
    expect(last('walk_back')).toBe(-1.6);
    expect(last('jump')).toBe(4.0);
    expect(last('charge')).toBe(5.3);
  });

  it('carry every bone the game asks a puppet about, and only their own sprites', () => {
    for (const beast of ['lion', 'bear']) {
      const kit = kitOf(beast);
      const bones = new Set(kit.bones.map((b) => b.name));
      for (const b of human.bones) expect(bones.has(b.name), `${beast} ${b.name}`).toBe(true);
      for (const l of kit.layers) expect(kit.sprites[`body_${l.piece}`], `${beast} ${l.piece}`).toBeTruthy();
    }
  });

  it('fall back to the nearest beast clip', () => {
    expect(beastClipFor('attack_power@hammer')).toBe('attack_power');
    expect(beastClipFor('finish_fold')).toBe('death');
    expect(beastClipFor('walk_fwd_guard')).toBe('walk_fwd');
    expect(beastClipFor('something')).toBe('idle');
  });
});
