/// <reference types="vite/client" />
import { finalLocked } from '../core/finale';
import { boutPlace, whereabouts } from '../core/travel';
import { findPlace } from '../data/kingdom';
import { beastHead } from './beastHead';
import type { SavedCharacter } from '../core/save';
import { WEAPONS } from '../data/weapons';
import type { Look } from '../rig/PaperRig';
import { leagueMedal } from './leagueMedal';
import { canView, initialLeague, roadDots, roadSpots } from './leagueRoad';
import { boutLook, leagueStandings, nextBout } from './leagueRules';
import type { LeagueState, LeagueStanding } from './leagueRules';
import { posterStage, uiArt } from './posterStage';
import './leagues.css';

/** Where the arena sends the gladiator for a league bout (the pre-fight screen builds the fighter from the id). */
export const boutUrl = (id: string) => `?view=prefight&bout=${encodeURIComponent(id)}`;
/** An ordinary bout against a random opponent: always open, also past a waiting nemesis and a finished ladder. */
export const ARENA_BOUT_URL = '?view=prefight&foe=random';

/** What the window borrows from the scene it opens over: the fighters' portraits and the living arena behind it. */
export interface LeagueStage {
  /** head and shoulders of a puppet with this look */
  portrait: (look: Look) => Promise<HTMLCanvasElement>;
  /** puts the cheering arena on the screen; the returned function takes it away */
  openArena: () => Promise<() => void>;
}

let scene: LeagueStage | undefined;
/** The town scene hands its stage over once; without one the window stands on a plain ground, without faces. */
export function useLeagueStage(stage: LeagueStage | undefined) {
  scene = stage;
}

const CLOSED: Readonly<Record<Exclude<LeagueState, 'open' | 'cleared'>, { note: string; why: string }>> = {
  locked: { note: 'locked', why: 'Beat the champion of the league below' },
  empty: { note: 'coming soon', why: 'Its fighters are not in the game yet' },
};
const STYLE: Readonly<Record<string, string>> = {
  aggressor: 'likes to attack', defender: 'likes to defend', lion: 'a lion from the royal menagerie', bear: 'a bear from the royal menagerie',
};

/**
 * The league ladder (#58) as a road to the champion. A banner for each of the five leagues; the open one shows its
 * fighters as portraits on a path: beaten ones sealed, the next one marked, the champion at the summit. Pointing at a
 * portrait tells who it is. "Fight" opens the pre-fight screen for the next bout, "Arena bout" for a fight outside the
 * ladder; "Town" and Escape leave. Keyboard: ←/→ along a row, ↑/↓ between banners, road and buttons, Enter presses.
 */
export function openLeagues(character: SavedCharacter): Promise<SavedCharacter> {
  const standings = leagueStandings(character);
  const ladder = nextBout(character);
  // a bout is fought where its league is (#68): elsewhere the button sends the gladiator to Bartek's cart
  const away = ladder && boutPlace(ladder.bout.id) !== whereabouts(character) ? findPlace(boutPlace(ladder.bout.id))! : undefined;
  // the final waits for the First Step's scroll from Kamionka (#316)
  const scroll = ladder && finalLocked(character, ladder.bout.id);
  const next = away || scroll ? undefined : ladder;
  const { stage, remove } = posterStage(`league-stage${scene ? '' : ' league-stage--plain'}`, `
    <nav class="league-banners" data-group="banners" aria-label="Leagues">${standings.map((s, i) => bannerHtml(s, i)).join('')}</nav>
    <div class="league-sheet" aria-hidden="true"></div>
    <div class="league-info" role="status"></div>
    <div class="league-road" data-group="road"></div>
    <div class="league-prize"></div>
    <div class="league-actions" data-group="actions">
      <button type="button" class="league-back" data-act="close">← Town</button>
      <button type="button" class="league-fight" data-act="fight"${next ? ` title="Fight ${escapeHtml(next.bout.name)}"` : away ? ` disabled title="Bartek’s cart in town goes to ${away.name}"` : ' disabled'}>${
        next ? `Fight ${next.bout.beast ? `the ${next.bout.beast}` : escapeHtml(next.bout.name.split(' ')[0])}` : away ? `Travel to ${away.name} first`
          : scroll ? 'Go home to Kamionka first' : 'No bout waiting'}</button>
      <button type="button" class="league-arena" data-act="arena" title="A fight outside the ladder, against a random opponent">Arena bout</button>
    </div>`);
  stage.setAttribute('role', 'dialog');
  stage.setAttribute('aria-modal', 'true');
  stage.setAttribute('aria-label', 'Leagues of Brackwater');

  const part = (cls: string) => stage.querySelector<HTMLElement>(`.${cls}`)!;
  const road = part('league-road');
  const info = part('league-info');
  const faces = new Map<string, Promise<string>>();
  let shown = initialLeague(standings);

  /** the card at the top left: the league, and the fighter being looked at */
  const tell = (index: number) => {
    const { league, won, bouts } = standings[shown];
    const picked = bouts[index];
    for (const node of road.querySelectorAll('.league-node')) node.classList.toggle('league-node--picked', node.getAttribute('data-bout') === String(index));
    const weapon = WEAPONS.find((w) => w.id === picked.bout.setup.equipment?.weapon)?.name;
    const facts = [`level ${picked.bout.level}`, weapon, STYLE[picked.bout.profile]].filter(Boolean).join(' · ');
    info.innerHTML = `<h2>${league.name} league</h2><p class="league-info__count">${won} of ${bouts.length} beaten</p>
      <p class="league-info__who"><b>${escapeHtml(picked.bout.name)}</b> ${escapeHtml(facts)}</p>
      ${picked.bout.champion && picked.state !== 'waiting' ? `<p class="league-info__line">“${escapeHtml(picked.bout.champion.line)}”</p>` : ''}`;
  };

  const show = (league: number) => {
    shown = league;
    const { bouts } = standings[league];
    const spots = roadSpots(bouts.length);
    for (const [i, banner] of [...stage.querySelectorAll('.league-banner')].entries()) banner.setAttribute('aria-pressed', String(i === league));
    const dots = spots.slice(1).flatMap((to, i) => roadDots(spots[i], to).map((d) =>
      `<i class="league-dot${bouts[i + 1].state === 'waiting' ? '' : ' league-dot--walked'}" style="left:${d.x}px;top:${d.y}px;transform:rotate(${d.turn}deg)"></i>`));
    const nodes = bouts.map(({ bout, state }, i) => {
      const champion = i === bouts.length - 1;
      const flag = state === 'next' ? 'Next' : champion ? 'Champion' : '';
      const says = `${bout.name}, level ${bout.level}${champion ? ', champion' : ''}, ${state === 'won' ? 'beaten' : state === 'next' ? 'next' : 'waiting'}`;
      return `<button type="button" class="league-node league-node--${state}${champion ? ' league-node--champion' : ''}" data-bout="${i}"
        style="left:${spots[i].x}px;top:${spots[i].y}px" aria-label="${escapeHtml(says)}">
        <span class="league-node__ring">${flag ? `<span class="league-node__flag">${flag}</span>` : ''}<span class="league-node__face"></span>${
          state === 'won' ? '<span class="league-node__seal">✓</span>' : ''}</span>
        <b>${escapeHtml(bout.name)}</b><small>level ${bout.level}</small></button>`;
    });
    road.innerHTML = dots.join('') + nodes.join('');

    for (const node of road.querySelectorAll<HTMLButtonElement>('.league-node')) {
      const i = Number(node.dataset.bout);
      for (const event of ['focus', 'click', 'pointerenter']) node.addEventListener(event, () => tell(i));
      if (!scene) continue;
      const { bout } = bouts[i];
      let face = faces.get(bout.id);
      // a beast from the menagerie (#60) shows its own head
      if (!face) faces.set(bout.id, face = (bout.beast ? beastHead(bout.beast) : scene.portrait(boutLook(bout))).then((canvas) => canvas.toDataURL()));
      void face.then((src) => {
        const img = document.createElement('img');
        img.src = src;
        img.alt = '';
        node.querySelector('.league-node__face')!.replaceChildren(img);
      }).catch(() => undefined);
    }

    const champion = bouts.at(-1)?.bout.champion;
    part('league-prize').innerHTML = champion
      ? `<img src="${uiArt(`weapons/${champion.weapon.family}${champion.weapon.tier}.png`)}" alt="">
        <span>Champion's prize · damage ${champion.weapon.damage}<b>${escapeHtml(champion.weapon.name)}</b></span>`
      : '';
    part('league-prize').hidden = !champion;
    // the card starts on the next fighter; on a cleared road, on the champion at the summit
    const at = bouts.findIndex((b) => b.state === 'next');
    tell(at >= 0 ? at : bouts.length - 1);
  };

  show(shown);
  const closeArena = scene?.openArena().catch(() => undefined);

  return new Promise((resolve) => {
    const keys = new AbortController();
    const close = () => {
      keys.abort();
      remove();
      void closeArena?.then((leave) => leave?.());
      resolve(character);
    };
    stage.addEventListener('click', (e) => {
      const button = (e.target as HTMLElement).closest('button');
      if (!button) return;
      if (button.dataset.league) show(Number(button.dataset.league));
      else if (button.dataset.act === 'close') close();
      else if (button.dataset.act === 'fight' && next) location.search = boutUrl(next.bout.id);
      else if (button.dataset.act === 'arena') location.search = ARENA_BOUT_URL;
    });
    // the window takes every key while it is open, so the town under it stays still
    window.addEventListener('keydown', (e) => {
      e.stopImmediatePropagation();
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (!e.key.startsWith('Arrow')) return;
      e.preventDefault();
      moveFocus(stage, e.key);
    }, { capture: true, signal: keys.signal });
    stage.querySelector<HTMLButtonElement>(next ? '.league-fight' : '.league-arena')!.focus({ preventScroll: true });
  });
}

function bannerHtml({ league, state, won, bouts }: LeagueStanding, i: number) {
  const open = canView({ league, state, won, bouts });
  const closed = state === 'locked' || state === 'empty' ? CLOSED[state] : undefined;
  const note = closed ? closed.note : `${won} / ${bouts.length}`;
  return `<button type="button" class="league-banner league-banner--${state}" data-league="${i}" aria-pressed="false"${
    open ? '' : ` disabled title="${closed?.why ?? ''}"`}>
    <span class="league-banner__name">${league.name}</span>${leagueMedal(league.id, 66, !open)}<small>${note}</small></button>`;
}

/** ←/→ walk along the row that has the focus, ↑/↓ step between the banners, the road and the buttons. */
function moveFocus(stage: HTMLElement, key: string) {
  const rows = ['banners', 'road', 'actions']
    .map((name) => [...stage.querySelectorAll<HTMLButtonElement>(`[data-group="${name}"] button:not(:disabled)`)])
    .filter((row) => row.length);
  const row = rows.findIndex((r) => r.includes(document.activeElement as HTMLButtonElement));
  if (row < 0) { rows.at(-1)?.[0].focus(); return; }
  const at = rows[row].indexOf(document.activeElement as HTMLButtonElement);
  if (key === 'ArrowLeft' || key === 'ArrowRight') {
    const step = key === 'ArrowRight' ? 1 : -1;
    rows[row][(at + step + rows[row].length) % rows[row].length].focus({ preventScroll: true });
  } else {
    const to = rows[Math.max(0, Math.min(rows.length - 1, row + (key === 'ArrowDown' ? 1 : -1)))];
    (to.find((b) => b.classList.contains('league-fight') || b.classList.contains('league-node--next') || b.getAttribute('aria-pressed') === 'true')
      ?? to[Math.min(at, to.length - 1)]).focus({ preventScroll: true });
  }
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}
