import type { Dialogue } from '../../core/dialogue';

/**
 * The last choice (#317), right after the final is won: the living Masters offer the title; Corvin's scrolls lie in
 * the sand. Flag `ending.choice` = 'accept' | 'refuse' | 'scrolls'; `core/endings.ts` turns it into the ending.
 */
export const LAST_CHOICE: Dialogue = {
  id: 'last-choice',
  start: 'title',
  nodes: [
    {
      id: 'title', speaker: 'Old Hask',
      lines: [
        '*The living Masters stand at the gilded chair. Old Hask holds out the Order\'s grey sash, his hand almost steady.*',
        '*In the sand by Corvin lie his scrolls: every master\'s weakness, every price.*',
      ],
      choices: [
        { label: 'Take the sash', effects: [{ kind: 'flag', flag: 'ending.choice', value: 'accept' }] },
        { label: 'Lay the title on the chair and walk out', effects: [{ kind: 'flag', flag: 'ending.choice', value: 'refuse' }] },
        { label: 'Pick up Corvin’s scrolls', effects: [{ kind: 'flag', flag: 'ending.choice', value: 'scrolls' }, { kind: 'reputation', changes: { order: -30, underworld: 20 } }] },
      ],
    },
  ],
};
