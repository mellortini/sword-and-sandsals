import type { Dialogue } from '../../core/dialogue';

/**
 * The choices of act 2 in Kragmoor (#313, docs/SCENARIUSZ.md act 2), each opened right after its story scene
 * (`StoryScene.dialogue`, src/data/story.ts).
 *
 * Bale, after the first Kragmoor win: a northerner chained in the pits for a debt. Flag `bale.freed` =
 * 'paid' | 'pits' | 'night' | 'left'. Paying costs gold; the pits are three fights without healing (a Might check
 * here: the bouts themselves wait for the pits' own rules); freeing him at night wins the Underworld and loses the Guild.
 * Freed, he joins the ludus (`ward.bale`).
 * D4 after the fifth Kragmoor win: why Magpie was thrown out of the Order. Flag `magpie.past` =
 * 'forgiven' | 'alone' | 'bait'; forgiven, his loyalty is full (`magpie.loyalty` 100); as bait he is wounded
 * (`magpie.wounded`) and you get the Grey Hand's trail (`greyhand.trail`).
 * Sorrel, after Kragmoor's champion: an acrobat who turns up by chance (Corvin's spy, act 3). She joins the ludus.
 */
export const BALE_CHAINS: Dialogue = {
  id: 'bale-chains',
  start: 'chains',
  nodes: [
    {
      id: 'chains', speaker: 'Bale',
      lines: [
        '*A big man in a cage by the pits, chained at the ankle, eating cold porridge with great dignity.*',
        'Forty gold of debt, and the pit-boss says I fight it off at two copper a bout. I\'ll be out by the next king.',
      ],
      choices: [
        {
          label: 'Pay his debt (120 gold, with the boss’s interest)', requires: [{ kind: 'gold', min: 120 }],
          effects: [{ kind: 'gold', amount: -120 }, { kind: 'flag', flag: 'bale.freed', value: 'paid' }, { kind: 'recruit', ward: 'bale' }],
          next: 'paid',
        },
        {
          label: '(the pits) Win him: three fights, no healing', check: { attribute: 'might', difficulty: 21 },
          effects: [{ kind: 'flag', flag: 'bale.freed', value: 'pits' }, { kind: 'recruit', ward: 'bale' }, { kind: 'reputation', changes: { fame: 5 } }],
          next: 'pits',
          nextOnFail: 'pits_lost',
        },
        {
          label: 'Come back at night with a crowbar',
          effects: [{ kind: 'flag', flag: 'bale.freed', value: 'night' }, { kind: 'recruit', ward: 'bale' }, { kind: 'reputation', changes: { underworld: 15, guild: -15 } }],
          next: 'night',
        },
        {
          label: 'Leave him to his porridge',
          effects: [{ kind: 'flag', flag: 'bale.freed', value: 'left' }],
          next: 'left',
        },
      ],
    },
    {
      id: 'paid', speaker: 'Bale',
      lines: ['*The boss counts the coins twice. Bale stands, and keeps standing for a while: he is very tall.*', 'I eat a lot. I hit harder.'],
    },
    {
      id: 'pits', speaker: 'Bale',
      lines: ['*Three fights. The last one you finish on your knees, but you finish it.*', 'You didn\'t even know me. Northerners remember that.'],
    },
    {
      id: 'pits_lost', speaker: 'Bale',
      lines: ['*The third man was fresher. You come round on the straw with Bale watching through the bars.*', 'Good try. Come back with money, or with a crowbar. I\'m not going anywhere.'],
      choices: [
        {
          label: 'Pay his debt (120 gold)', requires: [{ kind: 'gold', min: 120 }],
          effects: [{ kind: 'gold', amount: -120 }, { kind: 'flag', flag: 'bale.freed', value: 'paid' }, { kind: 'recruit', ward: 'bale' }],
          next: 'paid',
        },
        {
          label: 'The crowbar, then',
          effects: [{ kind: 'flag', flag: 'bale.freed', value: 'night' }, { kind: 'recruit', ward: 'bale' }, { kind: 'reputation', changes: { underworld: 15, guild: -15 } }],
          next: 'night',
        },
        { label: 'Not now', effects: [{ kind: 'flag', flag: 'bale.freed', value: 'left' }], next: 'left' },
      ],
    },
    {
      id: 'night', speaker: 'Bale',
      lines: ['*The lock gives on the third try. Somewhere a dog barks and nobody comes.*', 'The Guild will want a word with you. Let them want.'],
    },
    {
      id: 'left', speaker: 'Bale',
      lines: ['*He raises his spoon to you, without malice.* The porridge is not bad, if you don\'t look at it.'],
    },
  ],
};

export const MAGPIE_PAST: Dialogue = {
  id: 'magpie-past',
  start: 'truth',
  nodes: [
    {
      id: 'truth', speaker: 'Magpie',
      lines: [
        '*The Guild\'s ledger is open on the table. Magpie doesn\'t look at it, or at you.*',
        'Yes. The Order threw me out. I sold a Master\'s name to a man in a grey hood. I needed the money. He needed a door.',
        'Brann opened that door to him. That\'s on me.',
      ],
      choices: [
        {
          label: '“You told me. That\'s enough.”',
          effects: [{ kind: 'flag', flag: 'magpie.past', value: 'forgiven' }, { kind: 'flag', flag: 'magpie.loyalty', value: 100 }, { kind: 'reputation', changes: { order: 5 } }],
          next: 'forgiven',
        },
        {
          label: '“Stay out of the ludus. I\'ll run it.”',
          effects: [{ kind: 'flag', flag: 'magpie.past', value: 'alone' }],
          next: 'alone',
        },
        {
          label: '“Then you\'ll sell him one more name. Yours.”',
          effects: [{ kind: 'flag', flag: 'magpie.past', value: 'bait' }, { kind: 'flag', flag: 'magpie.wounded' }, { kind: 'flag', flag: 'greyhand.trail' }],
          next: 'bait',
        },
      ],
    },
    {
      id: 'forgiven', speaker: 'Magpie',
      lines: ['*He closes the ledger very carefully, as if it might wake.*', 'Partners, then. The real kind.'],
    },
    {
      id: 'alone', speaker: 'Magpie',
      lines: ['*He nods. He was expecting worse.*', 'The keys are on the nail. Feed Stub. He forgets.'],
    },
    {
      id: 'bait', speaker: 'Magpie',
      lines: [
        '*Two nights later Magpie walks into the trap with his own name on his lips. The Grey Hand comes, and leaves him bleeding.*',
        'But you saw which road he took. South.',
      ],
    },
  ],
};

export const SORREL_JOINS: Dialogue = {
  id: 'sorrel-joins',
  start: 'meet',
  nodes: [
    {
      id: 'meet', speaker: 'Sorrel',
      lines: [
        '*An acrobat hangs upside down from the ludus gate, eating your apple.*',
        'Your gate\'s badly hung. So am I. I\'m Sorrel. I go south too. I fight with knives, I eat little and I ask nothing.',
      ],
      choices: [
        { label: '“There\'s a bunk free.”', effects: [{ kind: 'flag', flag: 'sorrel.met', value: 'taken' }, { kind: 'recruit', ward: 'sorrel' }], next: 'taken' },
        { label: '“Give me back my apple.”', effects: [{ kind: 'flag', flag: 'sorrel.met', value: 'taken' }, { kind: 'recruit', ward: 'sorrel' }], next: 'apple' },
      ],
    },
    {
      id: 'taken', speaker: 'Sorrel',
      lines: ['*She drops to her feet without a sound.* You won\'t regret it. Probably.'],
    },
    {
      id: 'apple', speaker: 'Sorrel',
      lines: ['*She hands back the core with a bow and walks in as if she had always lived there.*'],
    },
  ],
};
