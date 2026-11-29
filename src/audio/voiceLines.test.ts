import { describe, expect, it } from 'vitest';
import manifest from '../../assets/sfx/voice/voices.json';
import { VOICE_LINES, speakLine, voiced } from './voiceLines';
import { GREETING } from '../data/greetings';

describe('recorded NPC lines (#74)', () => {
  it('lists every vendor’s greeting and every champion’s line once', () => {
    const ids = VOICE_LINES.map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const building of Object.keys(GREETING)) expect(ids).toContain(`vendor-${building}`);
    expect(ids.filter((id) => id.startsWith('champion-')).length).toBeGreaterThanOrEqual(8);
  });

  it('has a recording of the current words of every line (regenerate with tools/voices.py when a line changes)', () => {
    const recorded = new Map((manifest as { id: string; text: string }[]).map((m) => [m.id, m.text]));
    for (const line of VOICE_LINES) {
      expect(recorded.get(line.id), line.id).toBe(line.text);
      expect(voiced(line.id)).toBe(true);
    }
    expect(voiced('nobody')).toBe(false);
  });

  it('stays silent where there is no audio (tests, servers)', () => {
    expect(speakLine('nobody')).toBeUndefined();
  });
});
