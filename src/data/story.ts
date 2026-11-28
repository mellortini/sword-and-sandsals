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

/** the scene a league win unlocks, if any */
export function sceneAfter(boutId: string): StoryScene | undefined {
  return ACT1.find((s) => s.after === boutId);
}

/** seconds a subtitle stays when there is no recording: about the pace of a narrator, never rushed */
export function readingTime(line: string): number {
  const words = line.trim().split(/\s+/).filter(Boolean).length;
  return Math.min(7, Math.max(2.4, 0.9 + words * 0.36));
}
