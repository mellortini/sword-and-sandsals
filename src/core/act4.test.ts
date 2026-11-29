import { describe, expect, it } from 'vitest';
import { chapel, kindlerLost, ledgersDue, readLedgers, schools, schoolsRound, settleKindler } from './act4';
import { choose, dialogueProblems } from './dialogue';
import type { SavedCharacter } from './save';
import { flagOf, newStory, setFlag, storyOf } from './story';
import { masterDeadFlag } from './trials';
import { boutPlace, placeOpen } from './travel';
import { DIALOGUES } from '../data/dialogues';
import { SEFA_OASIS } from '../data/dialogues/act3';
import { LORD_HALE } from '../data/dialogues/act4';
import { findDungeon } from '../data/dungeons';
import { findPlace } from '../data/kingdom';
import { RED_SANDS_LADDER } from '../data/regions';
import { ACT4, THE_LEDGERS, sceneAfter } from '../data/story';
import { AURELON_TOURNAMENT } from '../data/tournament';
import { DEFAULT_LOOK } from '../rig/PaperRig';
import { LEAGUES } from '../ui/leagueRules';

const hero = (change: Partial<SavedCharacter> = {}, flags: Record<string, string | boolean | number> = {}): SavedCharacter => {
  let story = { ...newStory(), act: 4, day: 120 };
  for (const [k, v] of Object.entries(flags)) story = setFlag(story, k, v);
  return {
    name: 'Blank', level: 52, experience: 0, gold: 300, inventory: [], look: DEFAULT_LOOK,
    attributes: { might: 28, agility: 20, precision: 22, guard: 20, vitality: 24, stamina: 22, charm: 12, arcana: 2 },
    story, ...change,
  };
};
const inAurelon = { 'travel.at': 'aurelon' };

describe('act 4 in Aurelon (#315)', () => {
  it('runs the Great Tournament as the last league, fought in Aurelon: quarterfinal, semifinal, Corvin in the final', () => {
    expect(LEAGUES.at(-1)!.id).toBe('aurelon');
    expect(AURELON_TOURNAMENT.map((b) => b.id)).toEqual(['tournament-quarter', 'tournament-semi', 'tournament-final']);
    expect(AURELON_TOURNAMENT.every((b) => boutPlace(b.id) === 'aurelon')).toBe(true);
    const final = AURELON_TOURNAMENT.at(-1)!;
    expect(final.name).toBe('Ser Corvin Lach');
    expect(final.setup.boss).toEqual({});
    expect(final.setup.techniques!.length).toBe(4);
    // the capital opens after Red Sands' champion
    const aurelon = findPlace('aurelon')!;
    expect(placeOpen(hero({ story: { ...newStory(), act: 3 } }), aurelon)).toBe(false);
    expect(placeOpen(hero({ story: { ...newStory(), act: 3 }, leagueWins: [RED_SANDS_LADDER.at(-1)!.id] }), aurelon)).toBe(true);
  });

  it('plays Lord Hale’s offer after the quarterfinal and the jury after the semifinal; Sorrel can turn the offer', () => {
    for (const scene of ACT4) {
      expect(sceneAfter(scene.after)).toBe(scene);
      if (scene.dialogue) expect(DIALOGUES[scene.dialogue]).toBeDefined();
    }
    expect(ACT4.map((s) => s.after)).toEqual(['tournament-quarter', 'tournament-semi']);
    expect(dialogueProblems(LORD_HALE)).toEqual([]);
    const took = choose(hero(), LORD_HALE, 'offer', 0, 0.5);
    expect(took.ok && took.character.gold).toBe(600);
    expect(choose(hero(), LORD_HALE, 'offer', 2, 0.5)).toMatchObject({ ok: false, reason: 'unavailable' });
    const turned = choose(hero({}, { 'sorrel.side': 'double' }), LORD_HALE, 'offer', 2, 0.5);
    expect(turned.ok && flagOf(storyOf(turned.character), 'hale.letter')).toBe(true);
  });

  it('keeps the Kindler alive unless Sefa died and no rider warned him', () => {
    expect(chapel(hero())).toEqual({ kind: 'away' });
    expect(chapel(hero({}, inAurelon))).toMatchObject({ kind: 'trial' });
    const sefaDead = { ...inAurelon, [masterDeadFlag('sefa')]: true };
    expect(kindlerLost(hero({}, sefaDead))).toBe(true);
    expect(chapel(hero({}, sefaDead))).toEqual({ kind: 'trial', status: 'dead' });
    expect(flagOf(storyOf(settleKindler(hero({}, sefaDead))), masterDeadFlag('kindler'))).toBe(true);
    expect(kindlerLost(hero({}, { ...sefaDead, 'kindler.warned': true }))).toBe(false);
    // the rider is sent from the oasis, after the chase
    const warned = choose(hero(), SEFA_OASIS, 'chased', 0, 0.5);
    expect(warned.ok && flagOf(storyOf(warned.character), 'kindler.warned')).toBe(true);
    expect(warned.ok && warned.character.gold).toBe(260);
  });

  it('fights the Tournament of Schools a round a day with the best ward, out at the first loss', () => {
    expect(schools(hero()).kind).toBe('away');
    expect(schools(hero({}, inAurelon)).kind).toBe('no-ward');
    let c = hero({}, { ...inAurelon, 'ward.bale': true, 'ward.sorrel': true });
    const ready = schools(c);
    expect(ready).toMatchObject({ kind: 'ready', round: 0, ward: 'Sorrel' });
    const first = schoolsRound(c, 7);
    c = first.character;
    expect(first.round).toBe('quarterfinal');
    expect(first.bout.opponent).toMatch(/^Ludus Lach’s /);
    if (first.bout.won) {
      expect(schools(c)).toMatchObject({ kind: 'rested', round: 1 });
      expect(() => schoolsRound(c, 8)).toThrow(RangeError);
    } else expect(schools(c)).toEqual({ kind: 'done', result: 'out' });
    // three wins in three days win it
    let d = hero({}, { ...inAurelon, 'ward.quintus': true });
    for (let seed = 1, day = 120; schools(d).kind === 'ready' && seed < 200; seed++) {
      const r = schoolsRound(d, seed);
      if (!r.bout.won) { d = hero({}, { ...inAurelon, 'ward.quintus': true }); continue; }
      d = { ...r.character, story: { ...storyOf(r.character), day: ++day } };
    }
    expect(schools(d)).toEqual({ kind: 'done', result: 'won' });
  });

  it('brings Corvin’s ledgers out of the Crypts Under the Arena, read once', () => {
    expect(findDungeon('arena-crypts')!.prize!.flag).toBe('corvin.ledgers');
    expect(THE_LEDGERS.shots[0].image).toBe('story/act4_c4.jpg');
    const carried = hero({}, { 'corvin.ledgers': true });
    expect(ledgersDue(carried)).toBe(true);
    const read = readLedgers(carried);
    expect(flagOf(storyOf(read), 'corvin.evidence')).toBe(true);
    expect(ledgersDue(read)).toBe(false);
    expect(readLedgers(read)).toBe(read);
  });
});
