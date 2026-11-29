import type { Dialogue } from '../../core/dialogue';

/**
 * The choices of act 3 on the Red Sands (#314, docs/SCENARIUSZ.md act 3).
 *
 * D5, right after Sefa's trial is won: smoke over the oasis. Flag `sefa.oasis` = 'defended' | 'chased'. Defending it
 * (Corvin's mercenaries) keeps Sefa alive (`sefa.alive`); chasing the Grey Hand wins proof against him
 * (`greyhand.proof`) and Sefa dies (`master.sefa.dead`).
 * D6 after the third Red Sands win: Sorrel's letters to Corvin. Flag `sorrel.side` = 'double' | 'out' | 'guard'.
 * Turned (a Charm check), she stays as a double agent for act 4; thrown out or handed to the guard, she leaves the ludus.
 * Without Sorrel in the ludus the letters are found in her old bunk, and nothing is left to decide.
 */
export const SEFA_OASIS: Dialogue = {
  id: 'sefa-oasis',
  start: 'smoke',
  nodes: [
    {
      id: 'smoke', speaker: 'Sefa of the Dunes',
      lines: [
        '*Smoke over the palms. Riders in Corvin\'s colours at the wells, and far out on the dune, a grey hood walking away.*',
        'Go after him, if you want him. I can hold the wells alone. Probably.',
      ],
      choices: [
        {
          label: 'Stay and hold the oasis with her',
          effects: [{ kind: 'flag', flag: 'sefa.oasis', value: 'defended' }, { kind: 'flag', flag: 'sefa.alive' }, { kind: 'reputation', changes: { order: 10 } }],
          next: 'defended',
        },
        {
          label: 'Run after the Grey Hand',
          effects: [{ kind: 'flag', flag: 'sefa.oasis', value: 'chased' }, { kind: 'flag', flag: 'greyhand.proof' }, { kind: 'flag', flag: 'master.sefa.dead' }],
          next: 'chased',
        },
      ],
    },
    {
      id: 'defended', speaker: 'Sefa of the Dunes',
      lines: [
        '*By sunset the riders are gone and the wells are red. Sefa binds her arm with her teeth.*',
        'He got away. But I am still here to write letters. That counts for something.',
      ],
    },
    {
      id: 'chased', speaker: 'Sefa of the Dunes',
      lines: [
        '*You lose him in the dunes, but not before he drops a sealed order: Corvin\'s seal.*',
        '*When you come back, the oasis is quiet. Sefa lies by the well, her knives still in her hands.*',
        '*The Kindler is the last of them. He will be next.*',
      ],
      choices: [
        {
          // #315: warned, the Kindler is still alive in Aurelon
          label: 'Pay a rider to warn the Kindler (40 gold)', requires: [{ kind: 'gold', min: 40 }],
          effects: [{ kind: 'gold', amount: -40 }, { kind: 'flag', flag: 'kindler.warned' }],
        },
        { label: 'There is no one to send' },
      ],
    },
  ],
};

export const SORREL_SPY: Dialogue = {
  id: 'sorrel-spy',
  start: 'letters',
  nodes: [
    {
      id: 'letters', speaker: 'Sorrel',
      lines: [
        '*Letters under a loose board in the barracks. Small, neat hand. Every bout you fought, every ward you have, all for "Ser C."*',
        '*Sorrel watches you read them. She does not run.*',
      ],
      choices: [
        {
          label: '“Keep writing to him. But now you write what I tell you.”', requires: [{ kind: 'ward', ward: 'sorrel', name: 'Sorrel' }],
          check: { attribute: 'charm', difficulty: 10 },
          effects: [{ kind: 'flag', flag: 'sorrel.side', value: 'double' }, { kind: 'loyalty', ward: 'sorrel', amount: 20 }],
          next: 'double',
          failEffects: [{ kind: 'flag', flag: 'sorrel.side', value: 'out' }, { kind: 'dismiss', ward: 'sorrel' }],
          nextOnFail: 'refused',
        },
        {
          label: '“Get out of my ludus.”', requires: [{ kind: 'ward', ward: 'sorrel', name: 'Sorrel' }],
          effects: [{ kind: 'flag', flag: 'sorrel.side', value: 'out' }, { kind: 'dismiss', ward: 'sorrel' }],
          next: 'out',
        },
        {
          label: 'Hand her to the city guard', requires: [{ kind: 'ward', ward: 'sorrel', name: 'Sorrel' }],
          effects: [{ kind: 'flag', flag: 'sorrel.side', value: 'guard' }, { kind: 'dismiss', ward: 'sorrel' }, { kind: 'reputation', changes: { guild: 10 } }],
          next: 'guard',
        },
        {
          label: '(she is long gone) Burn the letters', requires: [{ kind: 'noFlag', flag: 'ward.sorrel' }],
          effects: [{ kind: 'flag', flag: 'sorrel.side', value: 'gone' }],
        },
      ],
    },
    {
      id: 'double', speaker: 'Sorrel',
      lines: ['*A long look. Then she takes a fresh sheet.* Dear Ser C. The fool suspects nothing. *She smiles.* Like that?'],
    },
    {
      id: 'refused', speaker: 'Sorrel',
      lines: ['*She shakes her head.* He pays better than loyalty does. Sorry. *She is over the wall before you can answer.*'],
    },
    {
      id: 'out', speaker: 'Sorrel',
      lines: ['*She takes her knives and nothing else.* You\'d have liked me, later.'],
    },
    {
      id: 'guard', speaker: 'Sorrel',
      lines: ['*The guard takes her by both arms. She lets them.* Tell Corvin I said hello. He\'ll know already.'],
    },
  ],
};
