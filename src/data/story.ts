/**
 * Act 1 story scenes (#64, rewritten for "The Seventh Step" in #298): short dioramas between Brackwater's leagues,
 * shown once, after each league champion falls. Pictures by blender/story_act1.py (assets/story/act1_<shot>.jpg),
 * the story is docs/SCENARIUSZ.md. A scene may end in a choice (`dialogue`, src/data/dialogues: D2, D3).
 * A line may get a narrator's recording later (`voice`, a path under assets/); without one the line is read as a subtitle.
 */

export interface StoryShot {
  /** path under assets/ */
  readonly image: string;
  /** subtitles in order, one at a time */
  readonly lines: readonly string[];
  /** narration per line, same order (optional; missing = subtitle only) */
  readonly voice?: readonly (string | undefined)[];
  /** where the slow camera drift goes, as a fraction of the picture: [x, y], e.g. [0.03, -0.02] */
  readonly drift?: readonly [number, number];
}

export interface StoryScene {
  readonly id: string;
  /** the league bout whose win plays this scene (a champion, src/data/leagues.ts) */
  readonly after: string;
  readonly title: string;
  readonly shots: readonly StoryShot[];
  /** a dialogue with a choice right after the pictures (`DIALOGUES` id) */
  readonly dialogue?: string;
}

export const ACT1: readonly StoryScene[] = [
  {
    id: 'act1-small-letters', after: 'bronze-champion', title: 'Small Letters',
    shots: [
      { image: 'story/act1_1a.jpg', drift: [0.0, -0.02], lines: [
        'Łukasz the herald called you by the wrong name. Twice. The crowd laughed until you won.',
        'Magpie pinned the bill to his wall, between a drowned champion and a man who once fought a bear.',
      ] },
      { image: 'story/act1_1b.jpg', drift: [0.03, 0.0], lines: [
        'That night he opened the Book of Duels and wrote your first entry. Small letters. Very small.',
        '“A hundred fights, witnessed and signed,” he said. “Then the Order looks at you. Then it laughs, probably.”',
      ] },
    ],
  },
  {
    // the id is older than the story it tells now (#298); saves and links know it by this name
    id: 'act1-the-erased', after: 'silver-champion', title: 'The Old School',
    shots: [
      { image: 'story/act1_2a.jpg', drift: [-0.02, 0.0], lines: [
        'After dark Magpie took you across the port, to a gate with no name over it.',
        'Behind it: an empty yard, a cracked well, and one fighter asleep on his feet. “That’s Stub. He’s the school.”',
      ] },
      { image: 'story/act1_2b.jpg', drift: [0.0, 0.02], lines: [
        'Mother Vesk’s ledger. Every line of it is Magpie’s debt, and her black seal sits at the bottom.',
        '“Partners,” said Magpie. “You win, I keep the gate open, and we both pay her on Ledger Day.”',
      ] },
    ],
  },
  {
    id: 'act1-under-the-counter', after: 'gold-champion', title: 'A Golden Cloak', dialogue: 'corvin-contract',
    shots: [
      { image: 'story/act1_5a.jpg', drift: [0.0, -0.02], lines: [
        'Ser Corvin Lach came to the ludus in a golden cloak, with a contract already written.',
        'Eleven champions have signed one like it. Every one of them still fights for him.',
      ] },
      { image: 'story/act1_5a.jpg', drift: [0.03, 0.02], lines: [
        'A dagger lay on the page, to hold it flat. Or so he said.',
      ] },
    ],
  },
  {
    id: 'act1-the-kindler', after: 'champion-of-pulpport', title: 'Under the Counter', dialogue: 'mirra-fire',
    shots: [
      { image: 'story/act1_3a.jpg', drift: [0.02, 0.0], lines: [
        'Mirra Inkwell showed you what she keeps under the counter.',
        'Greek fire. In a jar. The King’s alone, and very, very warm.',
      ] },
      { image: 'story/act1_3b.jpg', drift: [0.0, -0.02], lines: [
        'The royal notice on the harbour wall is plain: who sells the King’s fire, burns with it.',
      ] },
    ],
  },
  {
    id: 'act1-folio-calls', after: 'legend-champion', title: 'North',
    shots: [
      { image: 'story/act1_4a.jpg', drift: [0.0, 0.02], lines: [
        'That night a figure stood on the arena wall with a burning blade, gone before the guards looked up.',
        'Quintus had warned you at the gate, still bleeding: “Corvin doesn’t collect fighters. He collects masters.”',
      ] },
      { image: 'story/act1_4b.jpg', drift: [0.0, -0.02], lines: [
        'A grey hood. A mask. Sparks where the eyes should be. Old Hask did not laugh when you told him.',
      ] },
      { image: 'story/act1_5b.jpg', drift: [-0.03, 0.0], lines: [
        'His letter came the next day: Brann the Anvil takes pupils in the Kragmoor hills.',
        'You left Brackwater on the morning tide. North.',
      ] },
    ],
  },
];

/**
 * Act 2 in Kragmoor (#313): scenes after Kragmoor's league bouts (#67), and Brann's fall after his trial in the Flooded
 * Mines (`BRANN_FALLS`, played by the dungeon). Pictures by blender/story_act2.py (assets/story/act2_<shot>.jpg).
 */
export const ACT2: readonly StoryScene[] = [
  {
    id: 'act2-rain-town', after: 'kraftmoor-coldpress', title: 'Rain Town', dialogue: 'bale-chains',
    shots: [
      { image: 'story/act2_a1.jpg', drift: [0.02, 0.0], lines: [
        'Kragmoor: a mine town that has been raining since before the King was born.',
        'By the pits stands a cage, and in the cage a very large man, eating porridge with great dignity.',
      ] },
    ],
  },
  {
    id: 'act2-the-anvil', after: 'kraftmoor-drain', title: 'The Anvil',
    shots: [
      { image: 'story/act2_a2.jpg', drift: [0.0, -0.02], lines: [
        'Brann the Anvil keeps his forge at the mouth of the old mine. He looked at your hands, not your face.',
        '“The Flooded Mines. Bring me ore from the bottom, where the Foreman walks. Then we talk about standing still.”',
      ] },
    ],
  },
  {
    id: 'act2-what-magpie-did', after: 'kraftmoor-layer', title: 'What Magpie Did', dialogue: 'magpie-past',
    shots: [
      { image: 'story/act2_a5.jpg', drift: [0.02, 0.02], lines: [
        'Bale said it first, or the Guild’s archive did: a torn robe of the Order, and Magpie’s name crossed out beneath it.',
        'Somebody sold the Grey Hand the way to Brann’s door.',
      ] },
    ],
  },
  {
    id: 'act2-south', after: 'kraftmoor-foreman', title: 'South', dialogue: 'sorrel-joins',
    shots: [
      { image: 'story/act2_a6.jpg', drift: [-0.03, 0.0], lines: [
        'Kragmoor’s foreman went down in the mud, and the rain did not stop for him either.',
        'Hask’s letter came with the post-rider: “Sefa of the Dunes. Red Sands. Hurry. He knows the way now.”',
      ] },
    ],
  },
];

/** Brann's fall (#313): after his trial is won in the Flooded Mines. The Grey Hand comes that night; you lose. */
export const BRANN_FALLS: StoryScene = {
  id: 'act2-brann-falls', after: 'trial.brann', title: 'The Anvil Falls',
  shots: [
    { image: 'story/act2_a3.jpg', drift: [0.0, 0.02], lines: [
      'Brann taught you to stand like a stone. “Not still. Rooted.” It took all day and most of your skin.',
      'That night the forge went cold. Brann lay by his anvil, and a grey hood stood over him, sparks where the eyes should be.',
    ] },
    { image: 'story/act2_a4.jpg', drift: [0.02, -0.02], lines: [
      'You fought him. He knew Brann’s stance better than you did. He knew all of them.',
      'You woke in the rain, alive, because he let you. He took nothing. He was finished there.',
    ] },
  ],
};

/** the health the Grey Hand leaves the hero with after Brann's fall, as a share of the maximum */
export const GREY_HAND_LEAVES = 0.3;

/**
 * Act 3 on the Red Sands (#314): scenes after Red Sands' league bouts (#69); the oasis after Sefa's trial
 * (`SEFA_TRIAL_WON`, played by the arena, then D5) and the mask after the Grey Hand falls in the Tombs Under the Dune
 * (`THE_MASK`, played by the dungeon). Pictures by blender/story_act3.py (assets/story/act3_<shot>.jpg).
 */
export const ACT3: readonly StoryScene[] = [
  {
    id: 'act3-caravan-town', after: 'redsands-kesra', title: 'The Caravan Town',
    shots: [
      { image: 'story/act3_b1.jpg', drift: [0.02, 0.0], lines: [
        'Red Sands: a town of tents and sandstone that moves a little every year, wherever the wells are.',
        'Sefa of the Dunes keeps the oasis beyond it. “Your book is thin,” she said. “Come back when the wind knows your name.”',
      ] },
    ],
  },
  {
    id: 'act3-letters', after: 'redsands-nadia', title: 'Small, Neat Hand', dialogue: 'sorrel-spy',
    shots: [
      { image: 'story/act3_b3.jpg', drift: [0.0, -0.02], lines: [
        'Every night, after lights out, a candle in the barracks. Every morning, a rider on the road north.',
      ] },
    ],
  },
  {
    id: 'act3-the-capital', after: 'redsands-mirage', title: 'The Capital',
    shots: [
      { image: 'story/act3_b5.jpg', drift: [-0.02, 0.02], lines: [
        'The Mirage fell, and the sand covered the place before the crowd had stopped shouting.',
        'A letter waited at the caravanserai: the Kindler, in a burned chapel under Aurelon. The capital. The Great Tournament.',
      ] },
    ],
  },
];

/** Sefa's trial won (#314): the oasis burns that evening; D5 follows (`sefa-oasis`) */
export const SEFA_TRIAL_WON: StoryScene = {
  id: 'act3-smoke', after: 'trial.sefa', title: 'Smoke over the Oasis', dialogue: 'sefa-oasis',
  shots: [
    { image: 'story/act3_b2.jpg', drift: [0.02, -0.02], lines: [
      'Sefa taught you to step into the wind and leave it behind you, blind. Then she smelled the smoke.',
    ] },
  ],
};

/** the Grey Hand beaten at the bottom of the Tombs Under the Dune (#314): the mask comes off */
export const THE_MASK: StoryScene = {
  id: 'act3-the-mask', after: 'greyhand.mask', title: 'The Mask',
  shots: [
    { image: 'story/act3_b4.jpg', drift: [0.0, 0.02], lines: [
      'He went down on one knee in the sand of the tomb, and the mask came away in your hand.',
      'Under the grey hood, a golden collar. Ser Corvin Lach smiled, practised in a mirror. “Eleven champions,” he said. “And now the masters.”',
      'Then the floor gave way under the tomb’s old trap, and when the dust settled he was gone. North-east. To the capital.',
    ] },
  ],
};

/**
 * Act 4 in Aurelon (#315): scenes after the Great Tournament's quarterfinal (Lord Hale's offer) and semifinal (the
 * jury bought); the ledgers after the Crypts Under the Arena (`THE_LEDGERS`, played by the dungeon). Pictures by
 * blender/story_act4.py (assets/story/act4_<shot>.jpg). The final and what follows it are the finale's (#316, #317).
 */
export const ACT4: readonly StoryScene[] = [
  {
    id: 'act4-great-arena', after: 'tournament-quarter', title: 'The Great Arena', dialogue: 'lord-hale',
    shots: [
      { image: 'story/act4_c1.jpg', drift: [0.0, -0.02], lines: [
        'Aurelon’s Great Arena holds the whole of Brackwater twice over, and every seat had an opinion about you.',
      ] },
      { image: 'story/act4_c2.jpg', drift: [0.02, 0.0], lines: [
        'That evening a servant in purple brought you to a quiet room, a heavy purse, and Lord Hale.',
      ] },
    ],
  },
  {
    id: 'act4-the-jury', after: 'tournament-semi', title: 'The Jury',
    shots: [
      { image: 'story/act4_c3.jpg', drift: [-0.02, 0.0], lines: [
        'The final’s winner is named a Master by the living Masters. Four empty chairs and a fifth, gilded, for the jury’s new friend.',
        'Corvin had bought every chair. Old Hask laughed until he coughed. “Then win so hard they can’t pretend.”',
      ] },
    ],
  },
];

/** the Crypts Under the Arena cleared (#315): Corvin's ledgers read */
export const THE_LEDGERS: StoryScene = {
  id: 'act4-the-ledgers', after: 'corvin.ledgers', title: 'The Ledgers',
  shots: [
    { image: 'story/act4_c4.jpg', drift: [0.0, 0.02], lines: [
      'Under the bones of the first champions: Corvin’s ledgers. Every master’s name, every price, every night.',
      'Enough to put a lord’s friend in front of a court. If you live to bring them there.',
    ] },
  ],
};

/** the Tomb of the First Step cleared (#316): his last scroll, and its one sentence */
export const THE_LAST_SCROLL: StoryScene = {
  id: 'finale-last-scroll', after: 'firststep.scroll', title: 'The Last Scroll',
  shots: [
    { image: 'story/finale_d1.jpg', drift: [0.0, 0.02], lines: [
      'In the stone chest under Kamionka: a wooden spoon, a worn sandal, and one scroll with one sentence on it.',
      '“The seventh step is the one you take after the other six have failed.”',
      'Nobody gives it. You work it out. You went back to Aurelon for the final.',
    ] },
  ],
};

/** the Great Tournament's final won (#316): Corvin falls; what it makes of the hero is the endings' (#317) */
export const FINALE: readonly StoryScene[] = [
  {
    id: 'finale-seventh-step', after: 'tournament-final', title: 'The Seventh Step', dialogue: 'last-choice',
    shots: [
      { image: 'story/finale_d2.jpg', drift: [0.0, -0.02], lines: [
        'Six techniques, and he had them all. The seventh step was the one he never learned: the one after the others fail.',
        'Ser Corvin Lach went down in the sand of the Great Arena, and the gilded chair stood empty.',
      ] },
    ],
  },
];

/** the epilogues (#317), one per ending; pictures by blender/story_endings.py (assets/story/ending_<shot>.jpg) */
export const ENDINGS: Readonly<Record<'new-order' | 'old-order' | 'free-blade' | 'grey-hand' | 'lost', StoryScene>> = {
  'new-order': {
    id: 'ending-new-order', after: 'ending', title: 'The New Order',
    shots: [{ image: 'story/ending_e1.jpg', drift: [0.0, -0.02], lines: [
      'You took the title, and then you gave it away: to anyone who came to the ludus gate. Village boys first.',
      'Your ludus became the new Order. Magpie came back to it, if you forgave him. Stub sweeps the yard and calls it a temple.',
    ] }],
  },
  'old-order': {
    id: 'ending-old-order', after: 'ending', title: 'The Old Order',
    shots: [{ image: 'story/ending_e2.jpg', drift: [0.02, 0.0], lines: [
      'The living Masters took you into the Order of the Seventh Step, as it was, as it is.',
      'In Kamionka there are two statues now. Yours is the one the goats prefer.',
    ] }],
  },
  'free-blade': {
    id: 'ending-free-blade', after: 'ending', title: 'The Free Blade',
    shots: [{ image: 'story/ending_e3.jpg', drift: [-0.02, 0.0], lines: [
      'You laid the title on the gilded chair and walked out of the Great Arena on your own account.',
      'Fabian finished the song differently: no Master, no Order. Just a name the crowd would not stop shouting.',
    ] }],
  },
  'grey-hand': {
    id: 'ending-grey-hand', after: 'ending', title: 'The Grey Hand',
    shots: [{ image: 'story/ending_e4.jpg', drift: [0.0, 0.02], lines: [
      'You took Corvin’s scrolls. Every master’s weakness, every price, every name. His method works. It always did.',
      'When you went home, Kamionka did not know you. The grey hood fits well.',
    ] }],
  },
  lost: {
    id: 'ending-lost', after: 'ending', title: 'Next Year',
    shots: [{ image: 'story/ending_e5.jpg', drift: [0.0, -0.02], lines: [
      'Corvin was named a Master in front of the whole capital. He smiled like a mirror.',
      'Bartek was waiting with the cart. “Next year,” he said. “Second trip’s cheaper.”',
    ] }],
  },
};

/** a coda when Corvin goes before a court (#317): the Crypts' ledgers or Hale's letter */
export const COURT_SHOT: StoryShot = { image: 'story/ending_e6.jpg', drift: [0.02, 0.0], lines: [
  'And the ledgers went to the King’s court. Ser Corvin Lach stood trial, in a plain grey coat this time.',
] };

/** the scene a league win unlocks, if any */
export function sceneAfter(boutId: string): StoryScene | undefined {
  return [...ACT1, ...ACT2, ...ACT3, ...ACT4, ...FINALE].find((s) => s.after === boutId);
}

/** seconds a subtitle stays when there is no recording: about the pace of a narrator, never rushed */
export function readingTime(line: string): number {
  const words = line.trim().split(/\s+/).filter(Boolean).length;
  return Math.min(7, Math.max(2.4, 0.9 + words * 0.36));
}
