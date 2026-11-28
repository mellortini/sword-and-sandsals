import type { Dialogue } from '../../core/dialogue';

/**
 * Old Hask after his trial is won (#299, docs/SCENARIUSZ.md act 1, step 3): the truth about the Order of the Seventh
 * Step: four old men and women, and their scrolls. Sets `hask.truth`. Feint Step itself is taught by the trial
 * (`technique.feint_step`, #296).
 */
export const OLD_HASK_TRUTH: Dialogue = {
  id: 'old-hask-truth',
  start: 'paid',
  nodes: [
    {
      id: 'paid', speaker: 'Old Hask',
      lines: [
        '*He pushes a full mug across the table. Then, after some thought, drinks it himself.*',
        'Not one step back. Gerro will be talking about it for a week, and he never talks.',
        'You want the truth about the Order, I suppose. Everyone does, once they\'ve won something.',
      ],
      choices: [
        { label: '“Tell me.”', next: 'truth' },
        {
          label: '“Tell me what the songs leave out.”', requires: [{ kind: 'reputation', axis: 'fame', min: 10 }],
          effects: [{ kind: 'reputation', changes: { order: 3 } }], next: 'truth',
        },
      ],
    },
    {
      id: 'truth', speaker: 'Old Hask',
      lines: [
        'The Order of the Seventh Step. Banners, oaths, a hall with a hundred swords on the wall. That was a hundred years ago.',
        'Now it\'s four of us. Brann the Anvil in the Kragmoor hills. Sefa of the Dunes, out on the Red Sands. The Kindler, under Aurelon, where he oughtn\'t be.',
        'And me. Each of us keeps one scroll, one step. No hall. No banners. Four old fools and four pieces of paper.',
      ],
      next: 'step',
    },
    {
      id: 'step', speaker: 'Old Hask',
      lines: [
        'The feint you took from me — it\'s yours now. Use it when they expect the blow, not when you want to give it.',
        '*He taps the table, twice.* And if a man in a grey hood ever asks you where I drink — you never met me.',
      ],
      choices: [
        { label: '“A grey hood?”', effects: [{ kind: 'flag', flag: 'hask.truth' }, { kind: 'flag', flag: 'rumour.grey-hood' }], next: 'hood' },
        { label: '“I never met you.”', effects: [{ kind: 'flag', flag: 'hask.truth' }, { kind: 'reputation', changes: { order: 2 } }] },
      ],
    },
    {
      id: 'hood', speaker: 'Old Hask',
      lines: ['Forget I said it. *He doesn\'t laugh this time.* Go win your leagues, boy. Brann takes pupils, when they\'re ready.'],
    },
  ],
};
