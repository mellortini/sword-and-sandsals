import type { League } from '../core/leagues';

interface ChampionDialogue {
  readonly before: readonly [string, string];
  readonly after: { readonly playerWon: string; readonly playerLost: string };
}

/** English lines for each Brackwater champion (#298: "The Seventh Step"). After-bout lines use the player's result. */
export const CHAMPION_DIALOGUE = {
  bronze: {
    before: [
      'Brackwater has heard your name. Now show us what it is worth.',
      "The quay takes wagers in copper. Magpie takes names in his book. Let's see who leaves with yours.",
    ],
    after: {
      playerWon: 'Tell Magpie to sharpen his quill. You have earned a line of your own.',
      playerLost: 'I had to block twice. Come back when you can make me block three times.',
    },
  },
  silver: {
    before: [
      'A gate is only as strong as the one who holds it.',
      'I held the floodgate through three storms. You have until the bell.',
    ],
    after: {
      playerWon: 'Go on through. I know the sound a gate makes when it gives.',
      playerLost: 'The river never takes the same run at a gate twice. Learn from it.',
    },
  },
  gold: {
    before: [
      'The gold leaf comes off. The cut stays.',
      'The goldsmiths charge extra for gilding. I charge nothing for taking it off.',
    ],
    after: {
      playerWon: 'They will weigh my leaf after this. Let them. You earned the blade underneath.',
      playerLost: 'Keep your gold. Spend a little of that patience next time.',
    },
  },
  champion: {
    before: [
      'Stand where you like. The floor remembers everyone.',
      'There is a dent under your left foot. Last champion stood there too.',
    ],
    after: {
      playerWon: 'Leave the dent. The next one should know where you stood.',
      playerLost: 'You watched the hammer. Next time, watch the hand that lets it fall.',
    },
  },
  legend: {
    before: [
      'I took my first cut before your father was born. I have been paying for it ever since.',
      'A herald can forget a name. The sand remembers the weight.',
    ],
    after: {
      playerWon: 'I trained beside the Order once. Take the blade, and listen: Corvin doesn’t collect fighters. He collects masters.',
      playerLost: 'Before you come back, ask Old Hask why the Order stopped taking pupils.',
    },
  },
} as const satisfies Readonly<Record<League, ChampionDialogue>>;
