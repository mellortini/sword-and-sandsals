/**
 * The settings screen (#80), as data: every row reads and changes one saved setting. Choices step left / right
 * (wrapping), volumes are sliders 0..100 %. The screen (src/ui/settings.ts) only draws these rows.
 */
import { LANGS, language, setLanguage, t } from '../i18n';
import { CHANNELS, musicOff, setMusicOff, setVolume, volumes } from '../audio/volume';
import { GORE_MODES, goreMode, setGoreMode } from './gore';
import { paperShadows, setPaperShadows } from './graphics';
import { MOTION_MODES, motionMode, setMotionMode } from './motion';
import { TEXT_SIZES, cycleTextSize, textSizeIndex } from './textSize';

export interface ChoiceRow {
  readonly kind: 'choice';
  readonly id: string;
  readonly label: string;
  /** what the row says now */
  readonly value: () => string;
  /** -1 / +1: the previous / next choice, saved at once */
  readonly step: (dir: 1 | -1) => void;
  readonly hint: string;
}

export interface SliderRow {
  readonly kind: 'slider';
  readonly id: string;
  readonly label: string;
  /** 0..100 */
  readonly value: () => number;
  readonly set: (percent: number) => void;
  readonly hint: string;
}

export type SettingRow = ChoiceRow | SliderRow;

function cycle<T extends { id: string }>(list: readonly T[], now: string, dir: 1 | -1): T {
  const i = list.findIndex((x) => x.id === now);
  return list[(i + dir + list.length) % list.length];
}


export const SETTINGS: readonly SettingRow[] = [
  {
    // #78: the game's language; a change reloads the page so every text is read again
    kind: 'choice', id: 'language', label: t('settings.language'), hint: t('settings.languageHint'),
    value: () => LANGS.find((l) => l.id === language())!.name,
    step: (dir) => {
      setLanguage(cycle(LANGS, language(), dir).id);
      location.reload();
    },
  },
  {
    kind: 'choice', id: 'text', label: t('settings.text'), hint: t('settings.textHint'),
    value: () => TEXT_SIZES[textSizeIndex()].name, step: (dir) => { cycleTextSize(dir); },
  },
  {
    kind: 'choice', id: 'gore', label: t('settings.gore'), hint: t('settings.goreHint'),
    value: () => GORE_MODES.find((m) => m.id === goreMode())!.name, step: (dir) => setGoreMode(cycle(GORE_MODES, goreMode(), dir).id),
  },
  {
    kind: 'choice', id: 'motion', label: t('settings.motion'), hint: t('settings.motionHint'),
    value: () => MOTION_MODES.find((m) => m.id === motionMode())!.name, step: (dir) => setMotionMode(cycle(MOTION_MODES, motionMode(), dir).id),
  },
  {
    kind: 'choice', id: 'shadows', label: t('settings.shadows'), hint: t('settings.shadowsHint'),
    value: () => (paperShadows() ? t('common.on') : t('common.off')), step: () => setPaperShadows(!paperShadows()),
  },
  {
    kind: 'choice', id: 'music', label: t('settings.music'), hint: t('settings.musicHint'),
    value: () => (musicOff() ? t('common.off') : t('common.on')), step: () => setMusicOff(!musicOff()),
  },
  ...CHANNELS.map((c): SliderRow => ({
    kind: 'slider', id: `volume-${c}`, label: t(`volume.${c}`), hint: t(`volume.${c}Hint`),
    value: () => Math.round(volumes()[c] * 100), set: (percent) => setVolume(c, Math.min(100, Math.max(0, percent)) / 100),
  })),
];

/** a slider moves in steps of 5 % with the arrow keys */
export const SLIDER_STEP = 5;
