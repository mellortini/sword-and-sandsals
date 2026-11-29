import type { Dialogue } from '../../core/dialogue';

/**
 * The choices of act 1 (#298, docs/SCENARIUSZ.md act 1 and 6.4), each opened right after its story scene
 * (`StoryScene.dialogue`, src/data/story.ts).
 *
 * D2 after the Gold league: Ser Corvin Lach buys the gladiator's contract. Flag `corvin.contract` =
 * 'sold' | 'refused' | 'mocked'. Selling pays and costs Order; mocking him wins the crowd and his grudge.
 * D3 after the Champion league: Mirra's Greek fire under the counter. Flag `mirra.fire` =
 * 'bought' | 'refused' | 'informed'; informing puts her away (`mirra.jailed`) until the end of act 2 and wins the Guild (Co).
 */
export const CORVIN_CONTRACT: Dialogue = {
  id: 'corvin-contract',
  start: 'offer',
  nodes: [
    {
      id: 'offer', speaker: 'Ser Corvin Lach',
      lines: [
        '*A golden cloak, a smile that has been practised in a mirror.*',
        'Forty gold for the contract. Sixty, if you smile. I make champions, friend. I\'ve made eleven.',
      ],
      choices: [
        {
          label: '“Sold.”',
          effects: [
            { kind: 'flag', flag: 'corvin.contract', value: 'sold' }, { kind: 'gold', amount: 60 },
            { kind: 'reputation', changes: { order: -20 } },
          ],
          next: 'sold',
        },
        {
          label: '“Not for sale.”',
          effects: [{ kind: 'flag', flag: 'corvin.contract', value: 'refused' }, { kind: 'reputation', changes: { order: 10 } }],
          next: 'refused',
        },
        {
          label: '(to the crowd) “Who brought the peacock?”', check: { attribute: 'charm', difficulty: 9 },
          effects: [{ kind: 'flag', flag: 'corvin.contract', value: 'mocked' }, { kind: 'reputation', changes: { fame: 15 } }],
          next: 'mocked',
          failEffects: [{ kind: 'flag', flag: 'corvin.contract', value: 'refused' }, { kind: 'reputation', changes: { order: 10 } }],
          nextOnFail: 'silence',
        },
      ],
    },
    {
      id: 'sold', speaker: 'Ser Corvin Lach',
      lines: ['Smiling already. You\'ll go far, friend. Exactly as far as I say.'],
    },
    {
      id: 'refused', speaker: 'Ser Corvin Lach',
      lines: ['*He rolls the contract up, unhurried.* Everything is for sale. You just haven\'t heard the right number.'],
    },
    {
      id: 'mocked', speaker: 'Ser Corvin Lach',
      lines: ['*The stands roar. Corvin waits for the noise to die, still smiling.*', 'Enjoy it. Crowds forget.'],
    },
    {
      id: 'silence', speaker: 'Ser Corvin Lach',
      lines: ['*Nobody laughs. Corvin does, softly.* Keep the jokes for the sand, friend. The offer stands. Until it doesn\'t.'],
    },
  ],
};

/** what Mirra asks for a jar of the King's fire */
export const GREEK_FIRE_PRICE = 40;

export const MIRRA_FIRE: Dialogue = {
  id: 'mirra-fire',
  start: 'jar',
  nodes: [
    {
      id: 'jar', speaker: 'Mirra Inkwell',
      lines: [
        '*She lifts the jar an inch, then puts it back in the dark.*',
        `Forty gold. One jar. On a blade it burns through a shield. If the watch asks, you bought lamp oil.`,
      ],
      choices: [
        {
          label: `“I’ll take it.” (${GREEK_FIRE_PRICE} gold)`, requires: [{ kind: 'gold', min: GREEK_FIRE_PRICE }],
          effects: [
            { kind: 'gold', amount: -GREEK_FIRE_PRICE }, { kind: 'flag', flag: 'mirra.fire', value: 'bought' },
            { kind: 'reputation', changes: { underworld: 10 } },
          ],
          next: 'bought',
        },
        { label: '“Keep it under the counter.”', effects: [{ kind: 'flag', flag: 'mirra.fire', value: 'refused' }], next: 'refused' },
        {
          label: '“The watch will hear about this.”',
          effects: [
            { kind: 'flag', flag: 'mirra.fire', value: 'informed' }, { kind: 'flag', flag: 'mirra.jailed' },
            { kind: 'reputation', changes: { guild: 10, underworld: -10 } },
          ],
          next: 'informed',
        },
      ],
    },
    {
      id: 'bought', speaker: 'Mirra Inkwell',
      lines: ['Lamp oil. Say it.', '*She does not let go of the jar until you say it.*'],
    },
    {
      id: 'refused', speaker: 'Mirra Inkwell',
      lines: ['Sensible. Dull, but sensible. The offer keeps. The jar keeps better.'],
    },
    {
      id: 'informed', speaker: 'Mirra Inkwell',
      lines: ['*She looks at you for a long moment.* Then you\'d better win, champion. Nobody else will sell you anything that burns.'],
    },
  ],
};
