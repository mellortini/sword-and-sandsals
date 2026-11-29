/**
 * Recorded NPC lines (#74): the vendors' greetings and the league champions' words before their bout, cloned voices
 * made with Qwen3-TTS in ComfyUI (tools/voices.py). `VOICE_LINES` is every line that may be spoken; the recordings
 * that exist are listed in assets/sfx/voice/voices.json with the text they were made from, so a changed line falls
 * silent instead of saying the old words. Played on the voices channel, under the master volume.
 */
import manifest from '../../assets/sfx/voice/voices.json';
import { GREETING } from '../data/greetings';
import { LEAGUES } from '../ui/leagueRules';
import { volumes } from './volume';

export interface VoiceLine {
  readonly id: string;
  readonly text: string;
  /** which reference voice clones it: the vendors one, the champions another */
  readonly voice: 'vendor' | 'champion';
}

export const VOICE_LINES: readonly VoiceLine[] = [
  ...Object.entries(GREETING).map(([building, text]) => ({ id: `vendor-${building}`, text, voice: 'vendor' as const })),
  ...LEAGUES.flatMap((l) => l.bouts).filter((b) => b.champion).map((b) => ({ id: `champion-${b.id}`, text: b.champion!.line, voice: 'champion' as const })),
];

/** the recordings: id → the text they say */
const RECORDED: Readonly<Record<string, string>> = Object.fromEntries((manifest as { id: string; text: string }[]).map((m) => [m.id, m.text]));

/** a line has a recording of its current words */
export const voiced = (id: string) => {
  const line = VOICE_LINES.find((l) => l.id === id);
  return !!line && RECORDED[id] === line.text;
};

let playing: HTMLAudioElement | undefined;

/** say a line aloud if it is recorded; a new line cuts the one before */
export function speakLine(id: string): HTMLAudioElement | undefined {
  if (!voiced(id) || typeof Audio === 'undefined') return undefined;
  playing?.pause();
  const audio = new Audio(`${import.meta.env.BASE_URL}sfx/voice/${id}.mp3`);
  audio.volume = Math.min(1, volumes().master * volumes().voices);
  void audio.play().catch(() => undefined);
  playing = audio;
  return audio;
}
