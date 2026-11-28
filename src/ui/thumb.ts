import type { Thumb, ThumbChoice } from '../core/thumb';
import { addFonts } from './counter';
import './dialogue.css';

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/**
 * The crowd's thumb (#304, rules in core/thumb): the beaten champion on the sand, the stands' wish, and the hero's two
 * choices as the dialogue panel shows them (keys 1 and 2). There is no leaving: the arena waits for the answer.
 */
export function openThumb(champion: string, thumb: Thumb, joinChance: number): Promise<ThumbChoice> {
  addFonts();
  const root = document.createElement('div');
  root.className = 'dialogue';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-labelledby', 'thSpeaker');
  const wish = thumb === 'up'
    ? '*Thumbs up, all along the stands. They want the champion to live.*'
    : '*Thumbs down, row after row. The stands want an end.*';
  const lines = [`*${champion} kneels in the sand, blade dropped, waiting.*`, wish];
  const em = (l: string) => escapeHtml(l).replace(/\*([^*]+)\*/g, '<em>$1</em>');
  root.innerHTML = `<div class="dialogue__panel">
      <div class="dialogue__speaker" id="thSpeaker">The Crowd</div>
      <div class="dialogue__lines">${lines.map((l) => `<p>${em(l)}</p>`).join('')}</div>
      <div class="dialogue__choices">
        <button type="button" class="dialogue__choice" data-choice="spare"><span class="dialogue__key">1</span>`
          + `<span class="dialogue__tag">[Charm ${joinChance}%]</span> <span>Spare ${escapeHtml(champion)}. (May join your school.)</span></button>
        <button type="button" class="dialogue__choice" data-choice="finish"><span class="dialogue__key">2</span>`
          + `<span>Finish it.</span></button>
      </div>
    </div>`;
  document.body.append(root);

  return new Promise((resolve) => {
    const keys = new AbortController();
    const done = (choice: ThumbChoice) => {
      keys.abort();
      root.remove();
      resolve(choice);
    };
    root.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-choice]');
      if (b) done(b.dataset.choice as ThumbChoice);
    });
    window.addEventListener('keydown', (e) => {
      e.stopImmediatePropagation();
      if (e.key === '1') done('spare');
      else if (e.key === '2') done('finish');
    }, { capture: true, signal: keys.signal });
    root.querySelector<HTMLButtonElement>('[data-choice]')?.focus();
  });
}
