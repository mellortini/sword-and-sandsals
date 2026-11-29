import type { SavedCharacter } from '../core/save';
import { t } from '../i18n';
import { isFirstBout } from './rookieRules';

export interface TitleEntry {
  readonly id: 'continue' | 'new' | 'settings' | 'credits';
  readonly label: string;
  readonly note: string;
  /** `?view=` the entry opens; settings and credits open over the title instead */
  readonly view?: string;
}

/**
 * The main menu's entries, top to bottom. Without a saved gladiator there is no Continue. Continue goes to town, the hub
 * of a career. Two gladiators go to the pre-fight screen instead: one who has not finished a bout yet (the easy first
 * one) and one whose nemesis is waiting (#209), whom no building in town leads to.
 */
export function titleEntries(saved: SavedCharacter | null): TitleEntry[] {
  const career: TitleEntry[] = saved
    ? [{ id: 'continue', label: t('title.continue'), note: t('title.continueNote', { name: saved.name, level: saved.level }), view: isFirstBout(saved) || saved.nemesis ? 'prefight' : 'town' }]
    : [];
  return [
    ...career,
    { id: 'new', label: t('title.new'), note: t('title.newNote'), view: 'creator' },
    { id: 'settings', label: t('title.settings'), note: t('title.settingsNote') },
    { id: 'credits', label: t('title.credits'), note: t('title.creditsNote') },
  ];
}
