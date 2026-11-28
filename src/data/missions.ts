/**
 * The Map Table's missions of act 1 (#305, docs/SCENARIUSZ.md 5.5): wards sent out for a few days, a chance of success
 * shown before they go (`core/missions.ts`), what they bring back or what it costs, and an event card with a choice when
 * they return. Effects are the dialogues' (`core/dialogue.ts`, #292), so a card is shown as a one-node dialogue.
 */
import type { Attribute, Choice, Condition, Effect } from '../core/dialogue';

export interface MissionCard {
  readonly speaker: string;
  readonly success: readonly string[];
  readonly failure: readonly string[];
  /** the choice on return, either way; none = the card only reads */
  readonly choices?: readonly Choice[];
}

export interface Mission {
  readonly id: string;
  readonly title: string;
  readonly kind: 'scout' | 'hunt' | 'contract' | 'recruit' | 'smuggle' | 'sabotage' | 'rescue' | 'trail';
  readonly text: string;
  readonly days: number;
  /** wards it takes at least and at most */
  readonly wards: readonly [number, number];
  /** the attributes that make it go well */
  readonly skills: readonly Attribute[];
  /** the strength (`missionChance`) at which it is an even chance */
  readonly difficulty: number;
  /** what is promised and what is risked, for the card */
  readonly reward: string;
  readonly risk: string;
  readonly requires?: readonly Condition[];
  readonly success: readonly Effect[];
  readonly failure: readonly Effect[];
  /** percent chance each ward comes back wounded: after a success, after a failure */
  readonly woundRisk: readonly [number, number];
  /** gold added to Mother Vesk's debt on a failure */
  readonly failureDebt?: number;
  /** a recruit joins the list of recruits on success (werbunek, the captive) */
  readonly recruit?: 'market' | 'tavern';
  /** the trait that makes a ward better at it (percentage points per ward) */
  readonly trait?: { readonly id: string; readonly bonus: number };
  readonly card: MissionCard;
  /** done once and gone (the story's) */
  readonly once?: boolean;
}

export const MISSIONS: readonly Mission[] = [
  {
    id: 'scout-rival', title: 'Scout the Next Rival', kind: 'scout', days: 2, wards: [1, 1], skills: ['precision', 'agility'], difficulty: 18,
    text: 'Watch your next opponent train: the stance, the weapon, the habit.',
    reward: 'Intelligence on your next league opponent', risk: 'Caught snooping: a beating',
    success: [{ kind: 'flag', flag: 'intel.next' }], failure: [], woundRisk: [0, 30], trait: { id: 'sharp-eyed', bonus: 15 },
    card: {
      speaker: 'Stub', success: ['Leans on the left foot when tired. Drops the guard after a feint. Drinks before bouts.'],
      failure: ['They saw me. I ran. Mostly ran.'],
    },
  },
  {
    id: 'hunt-boar', title: 'The Marsh Boar', kind: 'hunt', days: 2, wards: [1, 2], skills: ['might', 'agility'], difficulty: 20,
    text: 'A farmer upriver pays for the tusks of a boar that has eaten his fence.',
    reward: '45 gold, morale', risk: 'Tusks',
    success: [{ kind: 'gold', amount: 45 }], failure: [], woundRisk: [10, 45],
    card: {
      speaker: 'The farmer', success: ['Tusks like a bishop\'s crook. Here\'s your silver, and a ham for the road.'],
      failure: ['It went back into the reeds. With one of your lads\' sandals.'],
      choices: [
        { label: '“Keep the ham for the kitchen.”', effects: [{ kind: 'reputation', changes: { fame: 1 } }] },
        { label: '“Sell the ham.” (+10 gold)', effects: [{ kind: 'gold', amount: 10 }] },
      ],
    },
  },
  {
    id: 'lord-contract', title: 'Escort for Lord Hale', kind: 'contract', days: 3, wards: [2, 3], skills: ['guard', 'vitality'], difficulty: 24,
    text: 'Lord Edric Hale needs swords beside his carriage to the capital road. He pays well and remembers names.',
    reward: '120 gold, Guild +5', risk: 'Road bandits: heavy wounds',
    success: [{ kind: 'gold', amount: 120 }, { kind: 'reputation', changes: { guild: 5 } }, { kind: 'flag', flag: 'hale.escorted' }],
    failure: [{ kind: 'reputation', changes: { guild: -3 } }], woundRisk: [15, 60],
    card: {
      speaker: 'Lord Edric Hale', success: ['Not a scratch on the carriage. Your school, Magpie\'s school? I will remember it.'],
      failure: ['A carriage wheel and two horses. I expected better from a school with a name.'],
      choices: [
        { label: '“Remember us for the sponsorship.”', requires: [{ kind: 'flag', flag: 'hale.escorted' }], effects: [{ kind: 'flag', flag: 'hale.sponsor' }] },
        { label: '“The road is the road, my lord.”' },
      ],
    },
  },
  {
    id: 'recruit-drive', title: 'Recruiting in the Villages', kind: 'recruit', days: 3, wards: [1, 2], skills: ['charm'], difficulty: 10,
    text: 'Walk the villages with a drum and a story. Somebody always wants to be a gladiator.',
    reward: 'A recruit on your list', risk: 'Days wasted', success: [], failure: [], woundRisk: [0, 0], recruit: 'market',
    trait: { id: 'showman', bonus: 15 },
    card: { speaker: 'Magpie', success: ['One of them can stand up straight. That\'s a start.'], failure: ['Every village had a cousin who died in the arena. Nobody came.'] },
  },
  {
    id: 'smuggle-fire', title: 'A Crate for Mirra', kind: 'smuggle', days: 2, wards: [1, 2], skills: ['agility', 'precision'], difficulty: 20,
    text: 'Mirra needs a crate carried past the harbour watch. Do not ask what is in it. You know what is in it.',
    reward: '90 gold, Underworld +10', risk: 'The watch: a fine and Order −5',
    requires: [{ kind: 'noFlag', flag: 'mirra.jailed' }],
    success: [{ kind: 'gold', amount: 90 }, { kind: 'reputation', changes: { underworld: 10 } }],
    failure: [{ kind: 'gold', amount: -40 }, { kind: 'reputation', changes: { order: -5 } }], woundRisk: [0, 20],
    card: {
      speaker: 'Mirra Inkwell', success: ['Lamp oil. Delivered. *She counts the coins twice and gives you one more.*'],
      failure: ['The watch has my crate and your names. I\'ve paid the sergeant. You owe me.'],
    },
  },
  {
    id: 'sabotage-lach', title: 'Nails in Ludus Lach', kind: 'sabotage', days: 3, wards: [1, 2], skills: ['agility', 'precision'], difficulty: 26,
    text: 'Corvin\'s school trains at dawn. A loosened beam, a cut strap, a sick cook: it would slow them for the season.',
    reward: 'Guild +8, Ludus Lach weakened', risk: 'Caught: Order −10, heavy wounds',
    requires: [{ kind: 'flag', flag: 'corvin.contract' }],
    success: [{ kind: 'reputation', changes: { guild: 8, underworld: 5 } }, { kind: 'flag', flag: 'lach.sabotaged' }],
    failure: [{ kind: 'reputation', changes: { order: -10 } }], woundRisk: [10, 55],
    card: {
      speaker: 'Stub', success: ['Their yard\'s a mess. Their cook\'s a mess. Corvin smiled at it, which was the worst part.'],
      failure: ['Corvin\'s men were waiting. He knew. How did he know?'],
      choices: [
        { label: '“Somebody here talks to Corvin.”', effects: [{ kind: 'flag', flag: 'lach.spy-suspected' }] },
        { label: '“Luck. Bad luck.”' },
      ],
    },
  },
  {
    id: 'rescue-captive', title: 'The Debtors\' Cage', kind: 'rescue', days: 2, wards: [2, 3], skills: ['might', 'guard'], difficulty: 24,
    text: 'Mother Vesk keeps a fighter in a cage under the fish market until his debt is paid. He fights well. He would fight for you.',
    reward: 'The captive joins your list, Order +5', risk: 'Mother Vesk\'s men: wounds, and she adds 50 to the debt',
    success: [{ kind: 'reputation', changes: { order: 5, underworld: -5 } }], failure: [{ kind: 'flag', flag: 'vesk.angered' }],
    woundRisk: [20, 60], recruit: 'tavern', failureDebt: 50,
    card: {
      speaker: 'The captive', success: ['Three years in that cage. Point me at somebody.'],
      failure: ['*The cage stays shut. Somebody in the dark laughs.*'],
    },
  },
  {
    id: 'grey-hand-trail', title: 'The Man in the Grey Hood', kind: 'trail', days: 4, wards: [1, 2], skills: ['precision', 'agility'], difficulty: 28,
    text: 'Old Hask saw a grey hood. The harbourmaster saw a ship with no name. Follow it as far as it goes.',
    reward: 'A trail to the Grey Hand, Order +3', risk: 'Whoever wears the hood',
    requires: [{ kind: 'flag', flag: 'rumour.grey-hood' }],
    success: [{ kind: 'flag', flag: 'greyhand.trail', value: 1 }, { kind: 'reputation', changes: { order: 3 } }], failure: [],
    woundRisk: [20, 70], trait: { id: 'sharp-eyed', bonus: 10 }, once: true,
    card: {
      speaker: 'Stub', success: ['The ship sailed north. Kragmoor. And it carried a crate of scrolls, sealed in grey wax.'],
      failure: ['We lost him in the fish market. Then he found us.'],
    },
  },
];

export const findMission = (id: string) => MISSIONS.find((m) => m.id === id);
