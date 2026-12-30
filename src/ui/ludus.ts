import { icon } from './icons';
import { LUDUS_ROOMS, ROOM_RULES, ludusOf, roomValue, upgradeCost, upgradeRoom } from '../core/ludus';
import type { LudusRoom } from '../core/ludus';
import type { SavedCharacter } from '../core/save';
import { storyOf } from '../core/story';
import { recruitSpared } from '../core/thumb';
import { readyToFight, setIronman } from '../core/wardFights';
import { marketOffers, recruit, wardCapacity, wardsOf } from '../core/wards';
import type { RecruitOffer, Ward } from '../core/wards';
import { wardsAway } from '../core/missions';
import { TRAIT_RULES } from '../data/traits';
import { GRUBY_KITCHEN, MAGPIE_ON_THE_WALL } from '../data/cameos';
import { addFonts } from './counter';
import type { LookPreview } from './lookPreview';
import { openWarTable } from './warTable';
import './forge.css';
import './tavern.css';
import './warTable.css';
import './ludus.css';

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** Magpie's first year, carved with a knife into the yard wall (docs/SCENARIUSZ.md 3) */
export const YARD_WALL = ['Mat', 'Adi', 'Bartek', 'Gruby', 'Fabian', 'Łukasz', 'Mikołaj'] as const;

/**
 * Magpie's ludus (#302; rules in core/ludus, core/wards, core/wardFights, core/missions): the wards drawn in their own
 * gear with their numbers, the seven rooms with their levels and upgrades, the recruits (today's market and the
 * champions who agreed to join), the Map Table, and Ironman or the safe ludus. Every choice is saved at once.
 * Opened from the town's bar once the Silver champion has fallen. The building itself waits for its render.
 */
export function openLudus(character: SavedCharacter, save: (character: SavedCharacter) => Promise<void>, preview?: LookPreview): Promise<SavedCharacter> {
  addFonts();
  const backdrop = document.createElement('div');
  backdrop.className = 'forge tavern ludus';
  backdrop.innerHTML = `
    <div class="forge__panel tavern__panel" role="dialog" aria-modal="true" aria-labelledby="ldTitle">
      <div class="forge__head">
        <h3 id="ldTitle">Magpie’s Ludus</h3>
        <div class="forge__name" id="ldBooks"></div>
        <div class="tavern__gold">${icon('coin')}Gold <b id="ldGold"></b></div>
      </div>
      <section aria-label="Wards"><h4 id="ldWardsTitle">Wards</h4><div class="ludus__wards" id="ldWards"></div></section>
      <section aria-label="Rooms"><h4>Rooms</h4><div class="ludus__rooms" id="ldRooms"></div></section>
      <section aria-label="Recruits"><h4>Recruits</h4><div class="tavern__quests" id="ldRecruits"></div></section>
      <div class="ludus__wall" aria-label="Names carved in the yard wall"><i>Carved in the yard wall:</i> ${YARD_WALL.join(' · ')}
        <span class="ludus__magpie">${MAGPIE_ON_THE_WALL}</span></div>
      <div class="forge__problem" id="ldProblem" role="status"></div>
      <div class="forge__actions">
        <button type="button" data-act="table">Map Table</button>
        <button type="button" data-act="ironman" id="ldIron"></button>
        <button type="button" data-act="leave">Leave</button>
      </div>
    </div>`;
  document.body.append(backdrop);
  const $ = (id: string) => backdrop.querySelector<HTMLElement>(`#${id}`)!;
  let current = character;
  let busy = false;
  const seed = 0x51ed27;

  const wardCard = (w: Ward, away: boolean) => `<section class="forge-item ludus-ward" style="--glow:0" aria-label="${escapeHtml(w.name)}">
      <div class="ludus-ward__picture" data-look="${escapeHtml(w.id)}"></div>
      <div class="forge-item__title"><span class="forge-item__name">${escapeHtml(w.name)}</span><span class="forge-item__tier">lv ${w.level} · ${w.family}</span></div>
      <div class="ludus-ward__traits">${w.traits.map((t) => `<span title="${escapeHtml(TRAIT_RULES[t].text)}">${escapeHtml(TRAIT_RULES[t].name)}</span>`).join(' · ') || '—'}</div>
      <div class="ludus-ward__bars">Loyalty <b>${w.loyalty}</b> · Morale <b>${w.morale}</b> · Fatigue <b>${w.fatigue}</b></div>
      <div class="ludus-ward__state">${away ? 'Out on a mission' : w.wounds.length ? w.wounds.map((x) => `${x.kind} wound`).join(', ') : readyToFight(w) ? 'Ready to fight' : 'Resting'}</div>
      ${!away && readyToFight(w) ? `<div class="tavern-quest__buttons"><button type="button" class="tavern__do" data-act="watch" data-ward="${escapeHtml(w.id)}">Watch a bout</button></div>` : ''}
    </section>`;

  const roomCard = (room: LudusRoom) => {
    const ludus = ludusOf(current)!;
    const rule = ROOM_RULES[room];
    const cost = upgradeCost(ludus, room);
    return `<section class="forge-item ludus-room" style="--glow:0" aria-label="${rule.name}">
      <div class="forge-item__title"><span class="forge-item__name">${rule.name}</span><span class="forge-item__tier">level ${ludus.rooms[room]}</span></div>
      <div class="ludus-room__value"><b>${roomValue(ludus, room)}</b> ${rule.purpose}</div>
      ${room === 'kitchen' && wardsOf(current).some((w) => w.id === 'gruby') ? `<div class="ludus-room__cook"><i>${GRUBY_KITCHEN}</i></div>` : ''}
      <div class="tavern-quest__buttons">${cost === undefined ? '<span class="ludus-room__max">Fully built</span>'
        : `<button type="button" class="tavern__do" data-act="upgrade" data-room="${room}" aria-disabled="${current.gold < cost}">Raise · ${cost} gold</button>`}</div>
    </section>`;
  };

  const offerCard = (o: RecruitOffer, spared: boolean, full: boolean) => `<section class="forge-item tavern-quest" style="--glow:0" aria-label="${escapeHtml(o.ward.name)}">
      <div class="forge-item__title"><span class="forge-item__name">${escapeHtml(o.ward.name)}</span><span class="forge-item__tier">lv ${o.ward.level} · ${o.ward.family}</span></div>
      <div class="tavern-quest__giver">${spared ? 'Waiting for a bed in your barracks' : 'At the market today'} · ${o.ward.traits.map((t) => TRAIT_RULES[t].name).join(', ')}</div>
      <div class="tavern-quest__buttons"><button type="button" class="tavern__do" data-act="${spared ? 'take-spared' : 'recruit'}" data-ward="${escapeHtml(o.ward.id)}"
        aria-disabled="${full || current.gold < o.price}">${full ? 'Barracks full' : o.price ? `Recruit · ${o.price} gold` : 'Take in'}</button></div>
    </section>`;

  const refresh = (focus?: string) => {
    const ludus = ludusOf(current);
    if (!ludus) return;
    const wards = wardsOf(current);
    const away = wardsAway(current);
    const cap = wardCapacity(ludus);
    const full = wards.length >= cap;
    $('ldGold').textContent = String(current.gold);
    $('ldBooks').textContent = `Debt to Mother Vesk ${ludus.debt} · Ledger Day on day ${ludus.nextLedger} (today ${storyOf(current).day})`;
    $('ldWardsTitle').textContent = `Wards · ${wards.length} / ${cap} beds`;
    $('ldWards').innerHTML = wards.length ? wards.map((w) => wardCard(w, away.has(w.id))).join('') : '<p class="ludus__empty"><i>No wards yet. The market has some, and so does Magpie’s patience.</i></p>';
    $('ldRooms').innerHTML = LUDUS_ROOMS.map(roomCard).join('');
    const market = marketOffers(current, seed).filter((o) => !wards.some((w) => w.id === o.ward.id));
    const spared = (current.spared ?? []).map((ward) => ({ ward, price: 0 }));
    $('ldRecruits').innerHTML = [...spared.map((o) => offerCard(o, true, full)), ...market.map((o) => offerCard(o, false, full))].join('');
    $('ldIron').textContent = ludus.ironman ? 'Ironman: on' : 'Safe ludus';
    $('ldIron').title = ludus.ironman ? 'A ward beaten to the sand may die. Click for the safe ludus.' : 'Wards are never lost in a bout. Click for Ironman.';
    if (preview) {
      for (const slot of backdrop.querySelectorAll<HTMLElement>('[data-look]')) {
        const ward = wards.find((w) => w.id === slot.dataset.look);
        if (ward) void preview(ward.look).then((canvas) => { if (slot.isConnected) slot.replaceChildren(canvas); });
      }
    }
    if (focus) backdrop.querySelector<HTMLElement>(focus)?.focus();
  };

  const commit = async (next: SavedCharacter, focus?: string) => {
    busy = true;
    try {
      await save(next);
      current = next;
      $('ldProblem').textContent = '';
      refresh(focus);
    } catch {
      $('ldProblem').textContent = 'The game could not be saved. Try again.';
    } finally {
      busy = false;
    }
  };

  return new Promise((resolve) => {
    const keys = new AbortController();
    const close = () => {
      keys.abort();
      backdrop.remove();
      resolve(current);
    };
    backdrop.addEventListener('click', async (e) => {
      const button = (e.target as HTMLElement).closest('button');
      if (!button || busy || button.getAttribute('aria-disabled') === 'true') return;
      const { act, room, ward } = button.dataset;
      if (act === 'leave') return close();
      if (act === 'watch' && ward) {
        location.search = `?view=aifight&ward=${encodeURIComponent(ward)}`;
        return;
      }
      if (act === 'table') {
        // the Map Table opens over the ludus; the ludus's keys wait while it is hidden
        busy = true;
        backdrop.hidden = true;
        current = await openWarTable(current, save);
        backdrop.hidden = false;
        busy = false;
        refresh('[data-act="table"]');
        return;
      }
      if (act === 'ironman') return commit(setIronman(current, !ludusOf(current)?.ironman), '#ldIron');
      if (act === 'upgrade' && room) {
        const done = upgradeRoom(current, room as LudusRoom);
        if (done.ok) await commit(done.character, `[data-room="${room}"]`);
        return;
      }
      if (act === 'recruit' && ward) {
        const offer = marketOffers(current, seed).find((o) => o.ward.id === ward);
        const done = offer && recruit(current, offer);
        if (done && done.ok) await commit(done.character, '[data-act="leave"]');
        else if (done) $('ldProblem').textContent = done.reason === 'full' ? 'The barracks are full. Raise them first.' : 'Not enough gold.';
        return;
      }
      if (act === 'take-spared' && ward) {
        const done = recruitSpared(current, ward);
        if (done.ok) await commit(done.character, '[data-act="leave"]');
        else $('ldProblem').textContent = done.reason === 'full' ? 'The barracks are full. Raise them first.' : 'They cannot join now.';
      }
    });
    window.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || backdrop.hidden) return;
      e.stopImmediatePropagation();
      close();
    }, { capture: true, signal: keys.signal });
    refresh('[data-act="leave"]');
  });
}
