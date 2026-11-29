import { describe, expect, it } from 'vitest';
import { choose, dialogueProblems } from './dialogue';
import { NG_GOLD, corvinTried, endingFor, endingOf, ludusLevel, newGamePlus, newOrderReady, peekLegacy, storeLegacy, takeLegacy, withEnding } from './endings';
import type { EndingId } from './endings';
import { newLudus } from './ludus';
import type { LudusState } from './ludus';
import type { SavedCharacter } from './save';
import { flagOf, newStory, setFlag, storyOf } from './story';
import { storyWard } from './wards';
import { DIALOGUES } from '../data/dialogues';
import { LAST_CHOICE } from '../data/dialogues/finale';
import { STORY_RECRUITS } from '../data/recruits';
import { COURT_SHOT, ENDINGS, FINALE } from '../data/story';
import { DEFAULT_LOOK } from '../rig/PaperRig';

const hero = (change: Partial<SavedCharacter> = {}, order = 0, flags: Record<string, boolean | string> = {}): SavedCharacter => {
  let story = { ...newStory(), act: 4, day: 160 };
  story = { ...story, reputation: { ...story.reputation, order } };
  for (const [k, v] of Object.entries(flags)) story = setFlag(story, k, v);
  return {
    name: 'Blank', level: 58, experience: 0, gold: 100, inventory: [], look: DEFAULT_LOOK,
    attributes: { might: 30, agility: 22, precision: 26, guard: 22, vitality: 28, stamina: 24, charm: 12, arcana: 2 }, story, ...change,
  };
};
/** a ludus with every room at `level` and three wards of loyalty 90 */
function school(level: number): Partial<SavedCharacter> {
  const base = newLudus(1);
  const ludus: LudusState = { ...base, rooms: Object.fromEntries(Object.keys(base.rooms).map((r) => [r, level])) as LudusState['rooms'] };
  const wards = STORY_RECRUITS.slice(0, 3).map((r) => ({ ...storyWard(r), loyalty: 90 }));
  return { ludus, wards };
}

describe('the endings (#317)', () => {
  it('the last choice after the final is registered and sound', () => {
    expect(FINALE[0].dialogue).toBe(LAST_CHOICE.id);
    expect(DIALOGUES[LAST_CHOICE.id]).toBe(LAST_CHOICE);
    expect(dialogueProblems(LAST_CHOICE)).toEqual([]);
    const picks = [0, 1, 2].map((i) => {
      const r = choose(hero(), LAST_CHOICE, 'title', i, 0.5);
      return r.ok ? flagOf(storyOf(r.character), 'ending.choice') : undefined;
    });
    expect(picks).toEqual(['accept', 'refuse', 'scrolls']);
  });

  it('reaches every ending from its story state', () => {
    // The New Order: the title, a ludus of level 3 and three loyal wards
    expect(ludusLevel(hero(school(3)))).toBe(3);
    expect(newOrderReady(hero(school(3)))).toBe(true);
    expect(endingFor(hero(school(3)), 'accept')).toBe('new-order');
    // a smaller ludus: the Old Order with its trust, else a free blade
    expect(newOrderReady(hero(school(2)))).toBe(false);
    expect(endingFor(hero(school(2), 30), 'accept')).toBe('old-order');
    expect(endingFor(hero({}, 29), 'accept')).toBe('free-blade');
    expect(endingFor(hero(school(3), 40), 'refuse')).toBe('free-blade');
    expect(endingFor(hero(school(3), 40), 'scrolls')).toBe('grey-hand');
    for (const id of ['new-order', 'old-order', 'free-blade', 'grey-hand', 'lost'] as EndingId[]) {
      expect(ENDINGS[id].shots[0].image).toMatch(/^story\/ending_e\d\.jpg$/);
      expect(endingOf(withEnding(hero(), id))).toBe(id);
    }
    expect(endingOf(hero())).toBeUndefined();
  });

  it('puts Corvin before a court with the Crypts’ ledgers or Hale’s letter', () => {
    expect(corvinTried(hero())).toBe(false);
    expect(corvinTried(hero({}, 0, { 'corvin.evidence': true }))).toBe(true);
    expect(corvinTried(hero({}, 0, { 'hale.letter': true }))).toBe(true);
    expect(COURT_SHOT.image).toBe('story/ending_e6.jpg');
  });

  it('New Game+: a new gladiator with the old hero as teacher and a purse by the old ending', () => {
    const store = new Map<string, string>();
    const storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };
    expect(takeLegacy(storage)).toBeUndefined();
    storeLegacy({ name: 'Old Blank', level: 58, ending: 'lost' }, storage);
    expect(peekLegacy(storage)).toBe('Old Blank');
    const legacy = takeLegacy(storage)!;
    expect(takeLegacy(storage)).toBeUndefined();
    const fresh: SavedCharacter = { name: 'New', level: 1, experience: 0, gold: 50, inventory: [], look: DEFAULT_LOOK, attributes: hero().attributes };
    const ng = newGamePlus(fresh, legacy);
    expect(ng.gold).toBe(50 + NG_GOLD.lost);
    expect(flagOf(storyOf(ng), 'ng.mentor')).toBe('Old Blank');
    expect(flagOf(storyOf(ng), 'ng.ending')).toBe('lost');
    expect(NG_GOLD.lost).toBeGreaterThan(NG_GOLD['new-order']);
    storage.setItem('folded-glory.legacy', '{broken');
    expect(takeLegacy(storage)).toBeUndefined();
  });
});
