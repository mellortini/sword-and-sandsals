import type { ActionOption, CombatAction } from '../core/types';
import { addFonts } from './counter';
import { FREE_LINE, LESSONS, afterAction, lessonTarget, meanwhileTarget } from './tutorialRules';
import './tutorial.css';

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/**
 * Magpie at the edge of the sand in the first bout (#76): a slip with his advice over the arena and the lesson's button
 * lit on the action bar. `show` before each of the player's turns, `took` with what was picked; "Got it" (or Escape on
 * the slip) skips the rest. Removes itself when the bout ends (`end`).
 */
export class FirstBoutCoach {
  private readonly slip = document.createElement('div');
  private index = 0;
  private skipped = false;

  constructor() {
    addFonts();
    this.slip.className = 'coach';
    this.slip.setAttribute('role', 'status');
    this.slip.setAttribute('aria-live', 'polite');
    this.slip.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).closest('[data-act="skip"]')) this.skip();
    });
    document.body.append(this.slip);
  }

  /** before the player's turn: Magpie's line and the button to press */
  show(options: readonly ActionOption[]) {
    this.unlight();
    if (this.skipped) return;
    const lesson = LESSONS[this.index];
    if (!lesson) {
      this.say(FREE_LINE, false);
      return;
    }
    const ready = lessonTarget(lesson, options);
    this.say(ready ? lesson.line : lesson.wait ?? lesson.line, true);
    const target = ready ?? meanwhileTarget(lesson, options);
    if (target) {
      // the bar draws its cards right after this call (in the same turn): light the card once they are there
      queueMicrotask(() => document.querySelector(`.action-card[data-action="${target}"]`)?.classList.add('action-card--coached'));
    }
  }

  /** the player picked: a lesson's action moves on to the next one */
  took(action: CombatAction | undefined) {
    this.unlight();
    this.index = afterAction(this.index, action);
  }

  end() {
    this.unlight();
    this.slip.remove();
  }

  private skip() {
    this.skipped = true;
    this.unlight();
    this.slip.remove();
  }

  private say(line: string, skippable: boolean) {
    const step = Math.min(this.index + 1, LESSONS.length);
    this.slip.innerHTML = `<b class="coach__who">Magpie</b><span class="coach__line">${escapeHtml(line)}</span>`
      + (skippable ? `<span class="coach__step">${step} / ${LESSONS.length}</span><button type="button" data-act="skip">Got it</button>` : '');
  }

  private unlight() {
    for (const card of document.querySelectorAll('.action-card--coached')) card.classList.remove('action-card--coached');
  }
}
