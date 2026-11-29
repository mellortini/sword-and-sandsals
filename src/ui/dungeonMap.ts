import { MIKOLAJ_PRICE, nextRooms } from '../core/dungeon';
import type { DungeonRoom, DungeonRun, RoomKind } from '../core/dungeon';
import type { Ward } from '../core/wards';
import type { DungeonDef } from '../data/dungeons';
import { addFonts } from './counter';
import './forge.css';
import './tavern.css';
import './dungeonMap.css';

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export const ROOM_NAMES: Readonly<Record<RoomKind, string>> = {
  fight: 'Fight', elite: 'Elite', boss: 'Boss', trap: 'Trap', chest: 'Chest', shrine: 'Shrine', event: 'Event', merchant: 'Old Mikołaj', treasure: 'Treasure',
};

/**
 * A panel over the dungeon (#308) in the tavern's paper: a title, body HTML and buttons. Resolves with the `data-pick`
 * of the button pressed (Escape picks `escape` when given). Keys 1-9 press the numbered buttons.
 */
function panel(title: string, body: string, buttons: readonly { pick: string; label: string; disabled?: boolean }[], escape?: string): Promise<string> {
  addFonts();
  const root = document.createElement('div');
  root.className = 'forge tavern dungeon-panel';
  root.innerHTML = `<div class="forge__panel tavern__panel" role="dialog" aria-modal="true" aria-labelledby="dgTitle">
      <div class="forge__head"><h3 id="dgTitle">${escapeHtml(title)}</h3></div>
      <div class="dungeon-panel__body">${body}</div>
      <div class="forge__actions">${buttons.map((b, i) => `<button type="button" data-pick="${escapeHtml(b.pick)}"
        ${b.disabled ? 'aria-disabled="true"' : ''}>${buttons.length > 1 ? `<span class="dialogue__key">${i + 1}</span> ` : ''}${escapeHtml(b.label)}</button>`).join('')}</div>
    </div>`;
  document.body.append(root);
  return new Promise((resolve) => {
    const keys = new AbortController();
    const done = (pick: string) => {
      keys.abort();
      root.remove();
      resolve(pick);
    };
    root.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-pick]');
      if (b && b.getAttribute('aria-disabled') !== 'true') done(b.dataset.pick!);
    });
    window.addEventListener('keydown', (e) => {
      e.stopImmediatePropagation();
      if (e.key === 'Escape' && escape) return done(escape);
      const n = Number(e.key);
      if (Number.isInteger(n) && n >= 1 && n <= buttons.length && !buttons[n - 1].disabled) done(buttons[n - 1].pick);
    }, { capture: true, signal: keys.signal });
    root.querySelector<HTMLButtonElement>('[data-pick]:not([aria-disabled="true"])')?.focus();
  });
}

/** before going down: who comes along (up to two wards), or back to town */
export async function openDungeonStart(def: DungeonDef, wards: readonly Ward[]): Promise<string[] | null> {
  const chosen = new Set<string>();
  for (;;) {
    const list = wards.length
      ? `<p>Up to two wards may come. Before each fight one of you steps out; the others watch your back (+1 Guard each).</p>
        <div class="war-mission__wards">${wards.map((w) => `<span>${chosen.has(w.id) ? '☑' : '☐'} ${escapeHtml(w.name)} <i>lv ${w.level}</i></span>`).join(' ')}</div>`
      : '<p>You go down alone.</p>';
    const pick = await panel(def.name, `<p><i>${def.surroundings === 'water' ? 'Knee-deep water.' : def.surroundings === 'wind' ? 'Sand on the wind.' : 'Darkness.'}`
      + `${def.noTechniques ? ' The Masters’ techniques do not work here.' : ''}</i></p>${list}`, [
      { pick: 'enter', label: 'Go down' },
      ...wards.map((w) => ({ pick: `ward:${w.id}`, label: `${chosen.has(w.id) ? 'Leave' : 'Take'} ${w.name}`, disabled: !chosen.has(w.id) && chosen.size >= 2 })),
      { pick: 'back', label: 'Back to town' },
    ], 'back');
    if (pick === 'enter') return [...chosen];
    if (pick === 'back') return null;
    const id = pick.slice('ward:'.length);
    if (chosen.has(id)) chosen.delete(id);
    else chosen.add(id);
  }
}

/** the map: rows from the entrance (bottom) to the boss (top); the rooms ahead can be picked; or leave with the loot */
export function openDungeonMap(run: DungeonRun, def: DungeonDef, names: ReadonlyMap<string, string>): Promise<string> {
  const ahead = new Set(nextRooms(run).map((r) => r.id));
  const depth = Math.max(...run.map.rooms.map((r) => r.depth));
  const rows = Array.from({ length: depth + 1 }, (_, d) => run.map.rooms.filter((r) => r.depth === d)).reverse();
  const cls = (r: DungeonRoom) => ['dungeon-room', `dungeon-room--${r.kind}`, run.visited.includes(r.id) ? 'is-visited' : '', r.id === run.at ? 'is-here' : '', ahead.has(r.id) ? 'is-ahead' : ''].join(' ');
  const party = run.party.length ? ` · ${run.party.map((p) => `${escapeHtml(names.get(p.id) ?? p.id)} ${p.out ? '(out)' : `${p.health} HP`}`).join(', ')}` : '';
  const body = `<div class="dungeon-status">Health <b>${run.health} / ${run.maxHealth}</b> · Loot <b>${run.loot.gold} gold</b>`
    + `${run.loot.potions.length ? ` · ${run.loot.potions.length} draught${run.loot.potions.length > 1 ? 's' : ''}` : ''}${party}</div>
    <div class="dungeon-map">${rows.map((row) => `<div class="dungeon-row">${row.map((r) => `<span class="${cls(r)}" title="${ROOM_NAMES[r.kind]}">${ROOM_NAMES[r.kind]}</span>`).join('')}</div>`).join('')}</div>`;
  const choices = nextRooms(run).map((r) => ({ pick: r.id, label: `Go to: ${ROOM_NAMES[r.kind]}` }));
  return panel(def.name, body, [...choices, { pick: 'leave', label: `Leave with ${run.loot.gold} gold` }]);
}

/** who steps out to fight this room */
export async function chooseFighter(run: DungeonRun, names: ReadonlyMap<string, string>, foe: string): Promise<string> {
  const able = run.party.filter((p) => !p.out);
  if (!able.length) return 'hero';
  return panel(`${foe} blocks the way`, '<p>Who steps out?</p>', [
    { pick: 'hero', label: `You (${run.health} HP)` },
    ...able.map((p) => ({ pick: p.id, label: `${names.get(p.id) ?? p.id} (${p.health} HP)` })),
  ]);
}

/** a room's result, read and gone */
export const openRoomNote = (title: string, text: string) => panel(title, `<p>${escapeHtml(text)}</p>`, [{ pick: 'ok', label: 'Go on' }], 'ok');

/** Old Mikołaj: buy a draught from the loot, or go on */
export const openMikolaj = (run: DungeonRun) => panel('Old Mikołaj', `<p><i>An old man with a sack, sitting on a crate as if he owned the dungeon.</i></p>
    <p>“A draught? ${MIKOLAJ_PRICE} gold. For you, ${MIKOLAJ_PRICE} gold.”</p>`, [
  { pick: 'buy', label: `Buy a draught (${MIKOLAJ_PRICE} gold of loot)`, disabled: run.loot.gold < MIKOLAJ_PRICE },
  { pick: 'go', label: 'Go on' },
], 'go');

/** the way out: what came home */
export function openDungeonLoot(run: DungeonRun, def: DungeonDef): Promise<string> {
  const how = run.ended === 'cleared' ? `${def.boss} is beaten.` : run.ended === 'lost' ? 'You fell. Someone dragged you out, and half of what you carried stayed below.' : 'You climb out while you still can.';
  const prize = run.loot.flags.length && def.prize ? `<p>And: <b>${escapeHtml(def.prize.name)}</b>.</p>` : '';
  return panel(run.ended === 'cleared' ? `${def.name}: cleared` : def.name, `<p>${escapeHtml(how)}</p>
    <p>You bring home <b>${run.loot.gold} gold</b>${run.loot.potions.length ? ` and ${run.loot.potions.length} draught${run.loot.potions.length > 1 ? 's' : ''}` : ''}.</p>${prize}`,
  [{ pick: 'town', label: 'Back to town' }], 'town');
}

const SURROUNDINGS: Readonly<Record<DungeonDef['surroundings'], string>> = {
  dark: 'dark below', water: 'knee-deep water', wind: 'sand on the wind',
};

/** the gate down (#313): the dungeons of the place the gladiator is in; the id of the one chosen, or 'back' */
export function openDungeonGate(dungeons: readonly DungeonDef[], place: string): Promise<string> {
  const body = dungeons.length
    ? dungeons.map((d) => `<p><b>${escapeHtml(d.name)}</b> · ${SURROUNDINGS[d.surroundings]} · ${d.rooms[0]}–${d.rooms[1]} rooms${
      d.endless ? ', and more each time' : ''}${d.trial ? ' · a Master’s trial' : ''}</p>`).join('')
      + '<p><i>A dungeon takes a day or two. What you carry out is yours; fall, and half of it stays below.</i></p>'
    : `<p>No way down in ${escapeHtml(place)}. Bartek’s cart goes to places that have one.</p>`;
  return panel(`Dungeons of ${place}`, body, [...dungeons.map((d) => ({ pick: d.id, label: `Go down: ${d.name}` })), { pick: 'back', label: 'Back' }], 'back');
}

/** a note with choices (#314: Sefa's oasis): the pick, or `escape` */
export const openChoiceNote = (title: string, text: string, buttons: readonly { pick: string; label: string; disabled?: boolean }[], escape: string) =>
  panel(title, `<p>${escapeHtml(text)}</p>`, buttons, escape);
