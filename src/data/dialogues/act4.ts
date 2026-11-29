import type { Dialogue } from '../../core/dialogue';

/**
 * The choice of act 4 in Aurelon (#315, docs/SCENARIUSZ.md act 4), after the Great Tournament's quarterfinal:
 * Lord Hale offers a fortune for losing the semifinal. Flag `hale.offer` = 'took' | 'refused' | 'turned'. Taking it
 * pays and costs Order; refusing wins Order; with Sorrel as a double agent (`sorrel.side` 'double') the offer is turned
 * against Corvin: Hale's sealed letter is proof (`hale.letter`).
 */
export const LORD_HALE: Dialogue = {
  id: 'lord-hale',
  start: 'offer',
  nodes: [
    {
      id: 'offer', speaker: 'Lord Hale',
      lines: [
        '*A purse on the table, heavy enough to bend it. Lord Hale does not sit; men like him lean.*',
        'Three hundred gold, for a bad afternoon in the semifinal. Nobody will think less of you. Nobody thinks of you at all.',
      ],
      choices: [
        {
          label: 'Take the purse',
          effects: [{ kind: 'flag', flag: 'hale.offer', value: 'took' }, { kind: 'gold', amount: 300 }, { kind: 'reputation', changes: { order: -20, underworld: 10 } }],
          next: 'took',
        },
        {
          label: '“Keep it. I fight to win.”',
          effects: [{ kind: 'flag', flag: 'hale.offer', value: 'refused' }, { kind: 'reputation', changes: { order: 10 } }],
          next: 'refused',
        },
        {
          label: '(Sorrel) Let her carry your answer to Corvin, and keep Hale’s letter', requires: [{ kind: 'flag', flag: 'sorrel.side', equals: 'double' }],
          effects: [{ kind: 'flag', flag: 'hale.offer', value: 'turned' }, { kind: 'flag', flag: 'hale.letter' }, { kind: 'reputation', changes: { guild: 10 } }],
          next: 'turned',
        },
      ],
    },
    {
      id: 'took', speaker: 'Lord Hale',
      lines: ['*He smiles the way Corvin does. They must share a mirror.* A wise afternoon. Lose it well.'],
    },
    {
      id: 'refused', speaker: 'Lord Hale',
      lines: ['*He picks the purse up again, unhurried.* Then you will lose it for nothing. That is the only difference.'],
    },
    {
      id: 'turned', speaker: 'Lord Hale',
      lines: [
        '*Sorrel takes the purse with a curtsey and your answer to "Ser C." in her sleeve.*',
        '*Hale\'s letter, with his seal and Corvin\'s name on it, stays with you.*',
      ],
    },
  ],
};
