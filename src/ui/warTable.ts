import { availableMissions, missionChance, missionNeeds, sendMission, wardsAway } from '../core/missions';
import { ludusOf, roomValue } from '../core/ludus';
import type { SavedCharacter } from '../core/save';
import { storyOf } from '../core/story';
import { wardsOf } from '../core/wards';
import { MISSIONS } from '../data/missions';
import type { Mission } from '../data/missions';
import { addFonts } from './counter';
import './forge.css';
import './tavern.css';
import './warTable.css';

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/**
 * The Map Table (#305, rules in core/missions): the missions out and when they come back, and the missions on offer as
 * cards: days, wards it takes, reward and risk. Tick the wards to send and the card shows the chance at once; Send keeps
 * the choice in the save. Missions whose requirements are not met are greyed out with what they lack.
 * Opened from the ludus (#302); until then `?view=town&wartable`.
 */
export function openWarTable(character: SavedCharacter, save: (character: SavedCharacter) => Promise<void>): Promise<SavedCharacter> {
  addFonts();
  const backdrop = document.createElement('div');
  backdrop.className = 'forge tavern war-table';
  backdrop.innerHTML = `
    <div class="forge__panel tavern__panel" role="dialog" aria-modal="true" aria-labelledby="wtTitle">
      <div class="forge__head">
        <h3 id="wtTitle">The Map Table</h3>
        <div class="forge__name" id="wtSlots"></div>
      </div>
      <section aria-label="Out now"><h4>Out now</h4><ul class="war-table__out" id="wtOut"></ul></section>
      <section aria-label="Missions"><h4>Missions</h4><div class="tavern__quests" id="wtMissions"></div></section>
      <div class="forge__problem" id="wtProblem" role="status"></div>
      <div class="forge__actions"><button type="button" data-act="leave">Leave</button></div>
    </div>`;
  document.body.append(backdrop);
  const $ = (id: string) => backdrop.querySelector<HTMLElement>(`#${id}`)!;
  let current = character;
  let busy = false;
  /** the wards ticked on each card */
  const picked = new Map<string, Set<string>>();

  const card = (m: Mission, open: boolean) => {
    const home = wardsOf(current).filter((w) => !wardsAway(current).has(w.id));
    const chosen = [...(picked.get(m.id) ?? [])].filter((id) => home.some((w) => w.id === id));
    const sent = home.filter((w) => chosen.includes(w.id));
    const [min, max] = m.wards;
    const chance = sent.length ? missionChance(m, sent) : undefined;
    const ready = open && chosen.length >= min && chosen.length <= max;
    const needs = open ? [] : missionNeeds(current, m);
    const who = m.wards[0] === m.wards[1] ? `${min} ward` : `${min}–${max} wards`;
    return `<section class="forge-item tavern-quest war-mission${open ? '' : ' war-mission--locked'}" style="--glow:0" aria-label="${escapeHtml(m.title)}">
      <div class="forge-item__title"><span class="forge-item__name">${escapeHtml(m.title)}</span><span class="forge-item__tier">${m.days} days · ${who}</span></div>
      <div class="tavern-quest__giver">${escapeHtml(m.text)}</div>
      <div class="war-mission__line"><b>Reward</b> ${escapeHtml(m.reward)}</div>
      <div class="war-mission__line"><b>Risk</b> ${escapeHtml(m.risk)}</div>
      ${open ? `<div class="war-mission__wards">${home.length ? home.map((w) => `<label><input type="checkbox" data-mission="${m.id}" data-ward="${escapeHtml(w.id)}" aria-label="Send ${escapeHtml(w.name)}"
        ${chosen.includes(w.id) ? 'checked' : ''}> ${escapeHtml(w.name)} <i>lv ${w.level}</i></label>`).join('') : '<i>Every ward is out or there are none.</i>'}</div>
      <div class="tavern-quest__buttons"><span class="war-mission__chance">${chance === undefined ? 'Pick who goes' : `Chance <b>${chance}%</b>`}</span>
        <button type="button" class="tavern__do" data-act="send" data-mission="${m.id}" aria-disabled="${!ready}">Send</button></div>`
        : `<div class="war-mission__line"><i>Needs ${escapeHtml(needs.join(', ') || 'another time')}</i></div>`}
    </section>`;
  };

  const refresh = (focus?: string) => {
    const ludus = ludusOf(current);
    const out = current.missions ?? [];
    const slots = ludus ? roomValue(ludus, 'maptable') : 0;
    $('wtSlots').textContent = `${out.length} / ${slots} out · day ${storyOf(current).day}`;
    const names = new Map(wardsOf(current).map((w) => [w.id, w.name]));
    $('wtOut').innerHTML = out.length ? out.map((a) => `<li><b>${escapeHtml(MISSIONS.find((m) => m.id === a.mission)?.title ?? a.mission)}</b> · `
      + `${a.wards.map((id) => escapeHtml(names.get(id) ?? id)).join(', ')} · back on day ${a.returns} · ${a.chance}%</li>`).join('')
      : '<li><i>Nobody is out.</i></li>';
    const open = availableMissions(current);
    const busyIds = new Set(out.map((a) => a.mission));
    $('wtMissions').innerHTML = MISSIONS.filter((m) => !busyIds.has(m.id) && (open.includes(m) || !m.once))
      .map((m) => card(m, open.includes(m))).join('');
    if (focus) backdrop.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
  };

  return new Promise((resolve) => {
    const keys = new AbortController();
    const close = () => {
      keys.abort();
      backdrop.remove();
      resolve(current);
    };
    backdrop.addEventListener('change', (e) => {
      const box = e.target as HTMLInputElement;
      if (!box.dataset.mission || !box.dataset.ward) return;
      const set = picked.get(box.dataset.mission) ?? new Set<string>();
      if (box.checked) set.add(box.dataset.ward);
      else set.delete(box.dataset.ward);
      picked.set(box.dataset.mission, set);
      refresh(`[data-mission="${box.dataset.mission}"][data-ward="${CSS.escape(box.dataset.ward)}"]`);
    });
    backdrop.addEventListener('click', async (e) => {
      const button = (e.target as HTMLElement).closest('button');
      if (!button || busy || button.getAttribute('aria-disabled') === 'true') return;
      if (button.dataset.act === 'leave') return close();
      if (button.dataset.act !== 'send' || !button.dataset.mission) return;
      const id = button.dataset.mission;
      const sent = sendMission(current, id, [...(picked.get(id) ?? [])], Math.floor(Math.random() * 0xffffffff));
      if (!sent.ok) {
        $('wtProblem').textContent = {
          closed: 'There is no ludus yet.', unknown: 'No such mission.', unavailable: 'That mission is not on offer now.',
          table: 'The Map Table has no room for another mission. Raise it in the ludus.', wards: 'Pick the right number of wards.',
          busy: 'One of them is already out.',
        }[sent.reason];
        return;
      }
      busy = true;
      try {
        await save(sent.character);
        current = sent.character;
        picked.delete(id);
        $('wtProblem').textContent = '';
        refresh('[data-act="leave"]');
      } catch {
        $('wtProblem').textContent = 'The game could not be saved. Try again.';
      } finally {
        busy = false;
      }
    });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        e.stopImmediatePropagation();
        close();
      }
    }, { capture: true, signal: keys.signal });
    refresh('input, [data-act="leave"]');
  });
}
