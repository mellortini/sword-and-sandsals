/// <reference types="vite/client" />
import { icon } from './icons';
import { t } from '../i18n';
import { openKingdomMap } from './kingdomMap';
import { whereabouts } from '../core/travel';
import { findPlace } from '../data/kingdom';
import type { SavedCharacter } from '../core/save';
import { sleepQuote } from '../core/home';
import { templeHealingQuote } from '../core/temple';
import { openEnchanter } from './enchanter';
import { openForge } from './forge';
import { openGear } from './gear';
import { openHome } from './home';
import { openDuelBook } from './duelBook';
import { BOOK_FULL, bookEntries, bookValue } from '../core/duelBook';
import { openLeagues } from './leagues';
import { ladderNote } from './leagueRules';
import { careerLoadout } from './gearRules';
import { equipmentSignal, recordForCareer, trophyCount } from './achievementRules';
import { showAchievements } from './achievementToast';
import { openTrophies } from './trophies';
import { openShop } from './shop';
import type { LookPreview } from './lookPreview';
import { openSkillTree } from './skillTree';
import { openTavern } from './tavern';
import { openTemple } from './temple';
import { openLudus } from './ludus';
import { openChoiceNote, openDungeonGate, openRoomNote } from './dungeonMap';
import { SEFA_TRIAL_URL, oasis } from '../core/act3';
import { KINDLER_TRIAL_URL, LACH, SCHOOL_ROUNDS, chapel, schools, schoolsRound, settleKindler } from '../core/act4';
import { DUNGEONS } from '../data/dungeons';
import { FIRST_STEP_MONUMENT, FIRST_STEP_TABLET } from '../data/cameos';
import { ludusOf } from '../core/ludus';
import { wardsOf } from '../core/wards';
import { QUESTS, questState } from '../core/quests';
import { openTrainer } from './trainer';
import { plural } from './townRules';
import './forge.css';
import './town.css';

type Save = (character: SavedCharacter) => Promise<void>;

interface Building {
  readonly id: string;
  readonly name: string;
  /** what the place is for, always the same */
  readonly purpose: string;
  /** the gladiator's state there, e.g. "2 skill points to spend" */
  readonly note: (c: SavedCharacter) => string;
  /** `preview` draws the gladiator in a look, for screens that try things on (the shops, #34) */
  readonly open: (c: SavedCharacter, save: Save, preview?: LookPreview) => Promise<SavedCharacter>;
}

/** what the oasis says (#314), by what it offers */
const OASIS_TEXT: Readonly<Record<'away' | 'unknown' | 'open' | 'closed' | 'won' | 'dead', string>> = {
  away: 'Beyond the Red Sands caravan town, where the wells are. Bartek’s cart goes south.',
  unknown: 'The caravan town talks about a woman at the oasis who fights with the wind. Win a bout in its arena first.',
  closed: 'Sefa reads your Book of Duels and hands it back. “Thin. Come back when the wind knows your name.”',
  won: 'The oasis is quiet. Sand Veil is yours: step into the wind and leave it blind.',
  dead: 'Her knives lie by the well, where she fell. The wind keeps the sand off them.',
  open: 'Sefa waits by the well.',
};
const oasisNote = (c: SavedCharacter) => {
  const at = oasis(c);
  return at.kind === 'away' ? 'on the Red Sands' : at.kind === 'unknown' ? 'not met yet' : at.status === 'open' ? 'her trial waits' : at.status;
};

/** what the chapel says (#315), by what it offers */
const CHAPEL_TEXT: Readonly<Record<'away' | 'open' | 'closed' | 'won' | 'dead', string>> = {
  away: 'A burnt chapel below the walls of Aurelon, where the Kindler keeps his fire. Bartek’s cart goes to the capital.',
  open: 'The Kindler waits by the altar.',
  closed: 'The Kindler weighs your Book of Duels in one hand. “Not heavy enough to burn yet.”',
  won: 'The chapel is warm now. Burning Edge is yours: a blow that sets the foe alight.',
  dead: 'The chapel is cold. The Grey Hand came before you did; nobody warned the Kindler.',
};
const chapelNote = (c: SavedCharacter) => {
  const at = chapel(c);
  return at.kind === 'away' ? 'below Aurelon' : at.status === 'open' ? 'his trial waits' : at.status;
};
const SCHOOLS_TEXT: Readonly<Record<'away' | 'no-ward' | 'rested' | 'won' | 'out', string>> = {
  away: 'Fought in Aurelon, school against school, during the Great Tournament.',
  'no-ward': 'A school needs a fighter. Take a ward into your ludus first.',
  rested: 'One round a day. Your fighter rests until tomorrow.',
  won: 'Your ludus won the Tournament of Schools. Ludus Lach has stopped smiling.',
  out: 'Ludus Lach knocked your school out. There is always next year.',
};
const schoolsNote = (c: SavedCharacter) => {
  const at = schools(c);
  return at.kind === 'away' ? 'in Aurelon' : at.kind === 'done' ? at.result : at.kind === 'ready' ? `the ${SCHOOL_ROUNDS[at.round]} waits` : at.kind;
};

/** the dungeons whose gate is where the gladiator is (#313) */
const dungeonsHere = (c: SavedCharacter) => DUNGEONS.filter((d) => d.place === whereabouts(c));

/** The town's places in the order the panel lists them (#201). Each opens its own screen. */
export const BUILDINGS: readonly Building[] = [
  { id: 'leagues', name: t('building.leagues'), purpose: t('building.leagues.purpose'), note: ladderNote, open: (c) => openLeagues(c) },
  { id: 'armourer', name: t('building.armourer'), purpose: t('building.armourer.purpose'), note: (c) => `${c.gold} gold`, open: (c, save, preview) => openShop('armourer', c, save, preview) },
  { id: 'weaponsmith', name: t('building.weaponsmith'), purpose: t('building.weaponsmith.purpose'), note: (c) => `${c.gold} gold`, open: (c, save, preview) => openShop('weaponsmith', c, save, preview) },
  {
    id: 'gear', name: t('building.gear'), purpose: t('building.gear.purpose'),
    note: (c) => plural(c.inventory.length, 'item') + ' in the pack', open: openGear,
  },
  {
    id: 'forge', name: t('building.forge'), purpose: t('building.forge.purpose'),
    note: (c) => { const m = c.forgeMaterials; return m ? `${m.scraps} scrap iron · ${m.glue} pitch` : 'no materials yet'; }, open: openForge,
  },
  { id: 'enchanter', name: t('building.enchanter'), purpose: t('building.enchanter.purpose'), note: (c) => `${c.gold} gold`, open: openEnchanter },
  {
    id: 'temple', name: t('building.temple'), purpose: t('building.temple.purpose'),
    note: (c) => { const { health, maxHealth } = templeHealingQuote(c); return health < maxHealth ? `wounded · ${health} / ${maxHealth} HP` : 'no wounds'; },
    open: openTemple,
  },
  {
    // the First Step's statue on the forum (#375): reading the plaque takes no time and changes nothing
    id: 'monument', name: t('building.monument'), purpose: t('building.monument.purpose'),
    note: () => 'read the plaque',
    open: async (c) => {
      await openRoomNote(FIRST_STEP_TABLET.title, `${FIRST_STEP_TABLET.lines.join(' ')} On the plaque: ${FIRST_STEP_MONUMENT}`);
      return c;
    },
  },
  {
    // Magpie's ludus (#302): its building on the left terrace (#367) and the town bar's button once it opens
    id: 'ludus', name: t('building.ludus'), purpose: t('building.ludus.purpose'),
    note: (c) => { const l = ludusOf(c); return l ? `${wardsOf(c).length} wards · debt ${l.debt}` : 'after the Silver league'; },
    // the building on the left terrace (#367) is there from the start; the gate opens after the Silver league
    open: (c, save, preview) => (ludusOf(c) ? openLudus(c, save, preview)
      : openRoomNote('Magpie’s Ludus', 'The gate is shut. Magpie takes partners, not visitors: beat the Silver league first.').then(() => c)),
  },
  {
    id: 'home', name: t('building.home'), purpose: t('building.home.purpose'),
    note: (c) => { const { health, maxHealth, day } = sleepQuote(c); return health < maxHealth ? `day ${day} · wounded` : `day ${day} · rested`; },
    open: openHome,
  },
  {
    id: 'trainer', name: t('building.trainer'), purpose: t('building.trainer.purpose'),
    note: (c) => ((c.attributePoints ?? 0) > 0 ? `${plural(c.attributePoints!, 'point')} to place` : 'nothing to place'),
    open: (c, save) => openTrainer(c, careerLoadout(c), save),
  },
  {
    id: 'skills', name: t('building.skills'), purpose: t('building.skills.purpose'),
    note: (c) => ((c.skillPoints ?? 0) > 0 ? `${plural(c.skillPoints!, 'point')} to spend` : `${c.skills?.length ?? 0} learned`),
    open: openSkillTree,
  },
  {
    id: 'tavern', name: t('building.tavern'), purpose: t('building.tavern.purpose'),
    note: (c) => {
      const ready = QUESTS.filter((q) => questState(c, q.id) === 'completed').length;
      return ready ? `${plural(ready, 'task')} to collect` : `${c.gold} gold`;
    },
    open: openTavern,
  },
  {
    id: 'book', name: t('building.book'), purpose: t('building.book.purpose'),
    note: (c) => `${bookValue(bookEntries(c))} / ${BOOK_FULL}`, open: (c) => openDuelBook(c),
  },
  {
    // #313: the way down to the dungeons of the place the gladiator is in (the Flooded Mines in Kragmoor)
    id: 'dungeons', name: t('building.dungeons'), purpose: t('building.dungeons.purpose'),
    note: (c) => `${plural(dungeonsHere(c).length, 'way')} down here`,
    open: async (c) => {
      const pick = await openDungeonGate(dungeonsHere(c), findPlace(whereabouts(c))!.name);
      if (pick !== 'back') location.search = `?view=arena&dungeon=${pick}`;
      return c;
    },
  },
  {
    // #314: Sefa of the Dunes keeps the oasis beyond the Red Sands caravan town; her trial is fought from there
    id: 'oasis', name: t('building.oasis'), purpose: t('building.oasis.purpose'), note: oasisNote,
    open: async (c) => {
      const at = oasis(c);
      if (at.kind !== 'trial' || at.status !== 'open') {
        await openRoomNote('Sefa’s Oasis', OASIS_TEXT[at.kind === 'trial' ? at.status : at.kind]);
        return c;
      }
      const pick = await openChoiceNote('Sefa’s Oasis', 'Sefa looks at your book, then at the sky. “The wind is up. Three bouts in the storm, and no healing between them.”',
        [{ pick: 'trial', label: 'Take Sefa’s trial' }, { pick: 'back', label: 'Not yet' }], 'back');
      if (pick === 'trial') location.search = SEFA_TRIAL_URL;
      return c;
    },
  },
  {
    // #315: the Kindler's burnt chapel below Aurelon: his trial, or his grave
    id: 'chapel', name: t('building.chapel'), purpose: t('building.chapel.purpose'), note: chapelNote,
    open: async (c, save) => {
      const fate = settleKindler(c);
      if (fate !== c) await save(fate).catch(() => undefined);
      const at = chapel(fate);
      if (at.kind !== 'trial' || at.status !== 'open') {
        await openRoomNote('The Burnt Chapel', CHAPEL_TEXT[at.kind === 'trial' ? at.status : at.kind]);
        return fate;
      }
      const pick = await openChoiceNote('The Burnt Chapel', 'The Kindler sets his blade alight with a taper. “Fire teaches fast. It also burns the teacher. Ready?”',
        [{ pick: 'trial', label: 'Take the Kindler’s trial' }, { pick: 'back', label: 'Not yet' }], 'back');
      if (pick === 'trial') location.search = KINDLER_TRIAL_URL;
      return fate;
    },
  },
  {
    // #315: the Tournament of Schools in Aurelon: the ludus's best ward against Ludus Lach, a round a day
    id: 'schools', name: t('building.schools'), purpose: t('building.schools.purpose'), note: schoolsNote,
    open: async (c, save) => {
      const at = schools(c);
      if (at.kind !== 'ready') {
        await openRoomNote('Tournament of Schools', SCHOOLS_TEXT[at.kind === 'done' ? at.result : at.kind]);
        return c;
      }
      const pick = await openChoiceNote('Tournament of Schools', `The ${SCHOOL_ROUNDS[at.round]} against ${LACH}. Your best is ${at.ward}.`,
        [{ pick: 'fight', label: `Send ${at.ward} in` }, { pick: 'back', label: 'Not today' }], 'back');
      if (pick !== 'fight') return c;
      const { character, bout, round } = schoolsRound(c, Math.floor(Math.random() * 0xffffffff));
      await save(character).catch(() => undefined);
      const after = schools(character);
      await openRoomNote(`The ${round}`, `${bout.name} ${bout.won ? 'beat' : 'lost to'} ${bout.opponent}. ${
        after.kind === 'done' ? (after.result === 'won' ? 'Your ludus wins the Tournament of Schools!' : 'Your ludus is out of the tournament.') : 'The next round is tomorrow.'}`);
      return character;
    },
  },
  {
    // #68: the kingdom's map; the cart takes the gladiator between the five places
    id: 'map', name: t('building.map'), purpose: t('building.map.purpose'), note: (c) => `In ${findPlace(whereabouts(c))!.name}`,
    open: (c, save) => openKingdomMap(c, save),
  },
  { id: 'trophies', name: t('building.trophies'), purpose: t('building.trophies.purpose'), note: (c) => `${trophyCount(c)} earned`, open: (c) => openTrophies(c) },
];

/**
 * Opens one building's screen and waits until it closes (#30). New gear from the pack may complete an armour set
 * (#203): that is recorded, saved and announced here, so every way into a building behaves the same.
 */
export async function visitBuilding(id: string, character: SavedCharacter, save: Save, preview?: LookPreview): Promise<SavedCharacter> {
  const place = BUILDINGS.find((b) => b.id === id);
  if (!place) return character;
  let current = await place.open(character, save, preview);
  if (place.id === 'gear' && current !== character) {
    const { character: recorded, unlocked } = recordForCareer(current, equipmentSignal(careerLoadout(current)));
    if (unlocked.length) {
      current = recorded;
      await save(current).catch(() => undefined);
      showAchievements(unlocked);
    }
  }
  return current;
}

/**
 * The town panel (#201): one card per building with what it is for and the gladiator's state there. A card opens its
 * screen over the town; when that closes, the town comes back with fresh notes. `onChange` hears every saved change
 * (the title updates its puppet and notes). Leave or Escape closes; arrows move between the cards.
 */
export function openTown(character: SavedCharacter, save: Save, onChange?: (c: SavedCharacter) => void, preview?: LookPreview): Promise<SavedCharacter> {
  const backdrop = document.createElement('div');
  backdrop.className = 'forge town';
  backdrop.innerHTML = `
    <div class="forge__panel town__panel" role="dialog" aria-modal="true" aria-labelledby="twTitle">
      <div class="forge__head">
        <h3 id="twTitle">Brackwater</h3>
        <div class="forge__name">${escapeHtml(character.name)} · level ${character.level}</div>
        <div class="town__gold">${icon('coin')}${t('town.gold')} <b id="twGold"></b></div>
      </div>
      <div class="town__places" id="twPlaces"></div>
      <div class="forge__actions town__leave"><button type="button" data-act="leave">${t('town.leave')}</button></div>
    </div>`;
  document.body.append(backdrop);

  const $ = (id: string) => backdrop.querySelector<HTMLElement>(`#${id}`)!;
  let current = character;
  let keys = new AbortController();

  const refresh = (focusId?: string) => {
    $('twGold').textContent = String(current.gold);
    $('twPlaces').innerHTML = BUILDINGS.map((b) => `<button type="button" class="town-place" data-place="${b.id}">
      <span class="town-place__name">${b.name}</span><span class="town-place__purpose">${b.purpose}</span>
      <span class="town-place__note">${escapeHtml(b.note(current))}</span></button>`).join('');
    backdrop.querySelector<HTMLButtonElement>(focusId ? `[data-place="${focusId}"]` : '.town-place')?.focus();
  };

  return new Promise((resolve) => {
    const close = () => {
      keys.abort();
      backdrop.remove();
      resolve(current);
    };
    const listen = () => {
      keys = new AbortController();
      window.addEventListener('keydown', (e) => {
        e.stopImmediatePropagation();
        if (e.key === 'Escape') close();
        else if (e.key.startsWith('Arrow')) {
          e.preventDefault();
          const cards = [...backdrop.querySelectorAll<HTMLButtonElement>('.town-place, [data-act="leave"]')];
          const at = cards.indexOf(document.activeElement as HTMLButtonElement);
          const cols = getComputedStyle($('twPlaces')).gridTemplateColumns.split(' ').length;
          const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowDown' ? cols : -cols;
          cards[at < 0 ? 0 : Math.max(0, Math.min(cards.length - 1, at + step))]?.focus();
        }
      }, { capture: true, signal: keys.signal });
    };
    backdrop.addEventListener('click', async (e) => {
      const button = (e.target as HTMLElement).closest('button');
      if (!button) return;
      if (button.dataset.act === 'leave') return close();
      const place = BUILDINGS.find((b) => b.id === button.dataset.place);
      if (!place) return;
      // the building's screen takes the keys while it is open
      keys.abort();
      backdrop.hidden = true;
      const before = current;
      current = await visitBuilding(place.id, current, save, preview);
      backdrop.hidden = false;
      if (current !== before) onChange?.(current);
      listen();
      refresh(place.id);
    });
    listen();
    refresh();
  });
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

export { townNote } from './townRules';
