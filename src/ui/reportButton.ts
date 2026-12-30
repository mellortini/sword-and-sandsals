/**
 * The Report button (#412): a paper tag in the top right corner of every screen. It opens a sheet where a player
 * picks Bug or Suggestion, writes what happened, adds up to three pictures (pastes a screenshot, drops or chooses a
 * file, or on a computer captures this tab) and sends it. The relay (tools/report-relay) turns the report into a GitHub
 * issue; when it can't be reached, the sheet offers GitHub's own "new issue" page filled in. Rules: reportRules.ts.
 */
import { language, t } from '../i18n';
import {
  ErrorLog, MAX_IMAGES, MAX_NAME, MAX_TEXT, REPORT_ENDPOINT, buildPayload, errorText, fitWithin, imageFromDataUrl,
  issueFallbackUrl, reportButtonShown, reportProblem,
} from './reportRules';
import type { ReportContext, ReportImage, ReportKind, ReportPayload } from './reportRules';
import './wood.css';
import './reportButton.css';

interface Picture { readonly image: ReportImage; readonly url: string }

const errors = new ErrorLog();
/** what was written but not sent stays when the sheet is closed */
const draft: { kind: ReportKind; text: string; name: string; pictures: Picture[] } = { kind: 'bug', text: '', name: '', pictures: [] };
/** closes the open sheet; null while none is open */
let closeSheet: (() => void) | null = null;

const ICON = `<svg viewBox="0 0 24 24" aria-hidden="true">
  <path d="M4 4.5h16a1.5 1.5 0 0 1 1.5 1.5v9.5a1.5 1.5 0 0 1-1.5 1.5h-9.6l-4.6 3.6V17H4a1.5 1.5 0 0 1-1.5-1.5V6A1.5 1.5 0 0 1 4 4.5z"
    fill="#9a6a2e" stroke="#3a2418" stroke-width="1.4" stroke-linejoin="round"/>
  <path d="M12 7.7v4.4" stroke="#fff4dc" stroke-width="2.2" stroke-linecap="round"/>
  <circle cx="12" cy="14.7" r="1.3" fill="#fff4dc"/></svg>`;

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** Puts the Report tag on the page (not in developer views) and starts noting console errors for reports. */
export function installReportButton(params: URLSearchParams): void {
  collectErrors();
  if (!reportButtonShown(params)) return;
  const tag = document.createElement('button');
  tag.type = 'button';
  tag.className = 'report-tag';
  tag.title = t('report.buttonHint');
  tag.setAttribute('aria-label', t('report.buttonHint'));
  tag.innerHTML = `${ICON}<span>${esc(t('report.button'))}</span>`;
  tag.addEventListener('click', (e) => {
    e.stopPropagation();
    openReport();
  });
  // some screens react to any press on the page (skipping a banner, say); a press on the tag is not one of them
  for (const type of ['pointerdown', 'mousedown', 'touchstart'] as const) {
    tag.addEventListener(type, (e) => e.stopPropagation(), { passive: true });
  }
  document.body.append(tag);
  // Registered before any screen's own key handler, so while the sheet is open no key reaches the game
  // (typing still works: stopping the event doesn't stop the browser from writing the letter).
  const guard = (e: KeyboardEvent) => {
    if (!closeSheet) return;
    e.stopImmediatePropagation();
    if (e.type === 'keydown' && e.key === 'Escape') closeSheet();
  };
  window.addEventListener('keydown', guard, { capture: true });
  window.addEventListener('keyup', guard, { capture: true });
}

function collectErrors() {
  window.addEventListener('error', (e) => errors.add(errorText([e.error ?? e.message])));
  window.addEventListener('unhandledrejection', (e) => errors.add(errorText(['Unhandled rejection:', e.reason])));
  // In a build only: wrapping console.error would point the dev tools' "where from" link at this file.
  if (import.meta.env.DEV) return;
  const original = console.error.bind(console);
  console.error = (...args: unknown[]) => {
    errors.add(errorText(args));
    original(...args);
  };
}

/** Opens the report sheet over whatever is on screen. */
export function openReport(): void {
  if (closeSheet) return;
  const root = document.createElement('div');
  root.className = 'report';
  root.innerHTML = `
    <div class="report__panel" role="dialog" aria-modal="true" aria-labelledby="reportTitle">
      <div class="report__head"><h3 id="reportTitle">${esc(t('report.title'))}</h3>
        <button type="button" class="report__x" data-act="close" aria-label="${esc(t('report.close'))}">×</button></div>
      <div class="report__form">
        <div class="report__kinds" role="radiogroup">
          <button type="button" role="radio" data-kind="bug">${esc(t('report.kindBug'))}</button>
          <button type="button" role="radio" data-kind="idea">${esc(t('report.kindIdea'))}</button>
        </div>
        <textarea maxlength="${MAX_TEXT}" aria-labelledby="reportTitle"></textarea>
        <div class="report__pics">
          <div class="report__pick"><span>${esc(t('report.dropHint'))}</span>
            <button type="button" data-act="choose">${esc(t('report.choose'))}</button>
            ${canCapture() ? `<button type="button" data-act="capture">${esc(t('report.capture'))}</button>` : ''}
          </div>
          <div class="report__thumbs"></div>
          <input type="file" accept="image/*" multiple hidden>
        </div>
        <input type="text" maxlength="${MAX_NAME}" autocomplete="nickname" placeholder="${esc(t('report.name'))}"
          aria-label="${esc(t('report.name'))}">
        <p class="report__note">${esc(t('report.public'))}</p>
        <p class="report__problem" role="status"></p>
        <div class="report__actions"><button type="button" data-act="close">${esc(t('report.cancel'))}</button>
          <button type="button" class="send" data-act="send">${esc(t('report.send'))}</button></div>
      </div>
    </div>`;
  document.body.append(root);

  const form = root.querySelector<HTMLElement>('.report__form')!;
  const text = root.querySelector<HTMLTextAreaElement>('textarea')!;
  const name = root.querySelector<HTMLInputElement>('input[type="text"]')!;
  const file = root.querySelector<HTMLInputElement>('input[type="file"]')!;
  const pics = root.querySelector<HTMLElement>('.report__pics')!;
  const thumbs = root.querySelector<HTMLElement>('.report__thumbs')!;
  const problem = root.querySelector<HTMLElement>('.report__problem')!;
  const sendButton = root.querySelector<HTMLButtonElement>('[data-act="send"]')!;
  const listening = new AbortController();
  const on = { signal: listening.signal };
  let sending = false;

  const say = (message: string, link?: { href: string; label: string }) => {
    problem.textContent = message;
    if (link) {
      const a = document.createElement('a');
      a.href = link.href;
      a.target = '_blank';
      a.rel = 'noopener';
      a.textContent = link.label;
      problem.append(' ', a);
    }
  };
  const showKind = () => {
    for (const b of root.querySelectorAll<HTMLElement>('[data-kind]')) b.setAttribute('aria-checked', String(b.dataset.kind === draft.kind));
    text.placeholder = t(draft.kind === 'bug' ? 'report.placeholderBug' : 'report.placeholderIdea');
  };
  const showPictures = () => {
    thumbs.replaceChildren(...draft.pictures.map((picture, i) => {
      const thumb = document.createElement('div');
      thumb.className = 'report__thumb';
      const img = new Image();
      img.src = picture.url;
      img.alt = '';
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.textContent = '×';
      remove.dataset.remove = String(i);
      remove.setAttribute('aria-label', t('report.remove'));
      thumb.append(img, remove);
      return thumb;
    }));
    const full = draft.pictures.length >= MAX_IMAGES;
    for (const b of root.querySelectorAll<HTMLButtonElement>('[data-act="choose"], [data-act="capture"]')) {
      b.disabled = full;
      b.title = full ? t('report.full', { max: MAX_IMAGES }) : '';
    }
  };
  const addPictures = async (blobs: readonly Blob[]) => {
    let bad = false;
    for (const blob of blobs) {
      if (draft.pictures.length >= MAX_IMAGES) {
        say(t('report.full', { max: MAX_IMAGES }));
        break;
      }
      const picture = await pictureFrom(blob);
      if (picture) draft.pictures.push(picture);
      else bad = true;
    }
    if (bad) say(t('report.badImage'));
    showPictures();
  };

  const close = () => {
    listening.abort();
    root.remove();
    closeSheet = null;
    document.querySelector<HTMLElement>('.report-tag')?.focus();
  };
  closeSheet = close;

  const finish = (number: number, url: string) => {
    draft.text = '';
    draft.pictures = [];
    const done = document.createElement('div');
    done.className = 'report__done';
    done.innerHTML = `<p>${esc(t('report.sent', { number }))}</p>
      <div><a class="send" target="_blank" rel="noopener">${esc(t('report.view'))}</a>
      <button type="button" data-act="close">${esc(t('report.close'))}</button></div>`;
    done.querySelector('a')!.href = url;
    form.replaceWith(done);
    done.querySelector<HTMLElement>('[data-act="close"]')!.focus();
  };

  const send = async () => {
    if (sending) return;
    const trouble = reportProblem(text.value);
    if (trouble) {
      say(t(trouble, { max: MAX_TEXT }));
      text.focus();
      return;
    }
    const payload = buildPayload(draft.kind, text.value, name.value, draft.pictures.map((p) => p.image), reportContext());
    sending = true;
    sendButton.disabled = true;
    sendButton.textContent = t('report.sending');
    say('');
    const result = await post(payload);
    sending = false;
    if (!root.isConnected) return;
    sendButton.disabled = false;
    sendButton.textContent = t('report.send');
    if (result.ok) finish(result.number, result.url);
    else say(t(result.busy ? 'report.busy' : 'report.failed'), { href: issueFallbackUrl(payload), label: t('report.openGithub') });
  };

  root.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    if (target === root) return close();
    const button = target.closest<HTMLElement>('button');
    if (!button) return;
    if (button.dataset.kind) {
      draft.kind = button.dataset.kind as ReportKind;
      showKind();
    } else if (button.dataset.remove) {
      draft.pictures.splice(+button.dataset.remove, 1);
      showPictures();
    } else if (button.dataset.act === 'close') close();
    else if (button.dataset.act === 'send') void send();
    else if (button.dataset.act === 'choose') file.click();
    else if (button.dataset.act === 'capture') {
      say('');
      captureTab(root).then((picture) => {
        if (picture) draft.pictures.push(picture);
        showPictures();
      }, () => say(t('report.captureFailed')));
    }
  }, on);
  // the game must not take presses made on the sheet (a screen listening to the whole page, say)
  for (const type of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'wheel'] as const) {
    root.addEventListener(type, (e) => e.stopPropagation(), { passive: true, signal: listening.signal });
  }
  text.addEventListener('input', () => { draft.text = text.value; }, on);
  name.addEventListener('input', () => { draft.name = name.value; }, on);
  file.addEventListener('change', () => {
    void addPictures([...(file.files ?? [])]);
    file.value = '';
  }, on);
  document.addEventListener('paste', (e) => {
    const images = [...(e.clipboardData?.items ?? [])].filter((item) => item.kind === 'file' && item.type.startsWith('image/'));
    if (!images.length) return;
    e.preventDefault();
    void addPictures(images.map((item) => item.getAsFile()).filter((f): f is File => !!f));
  }, on);
  root.addEventListener('dragover', (e) => {
    e.preventDefault();
    pics.classList.add('over');
  }, on);
  root.addEventListener('dragleave', (e) => {
    if (!root.contains(e.relatedTarget as Node | null)) pics.classList.remove('over');
  }, on);
  root.addEventListener('drop', (e) => {
    e.preventDefault();
    pics.classList.remove('over');
    void addPictures([...(e.dataTransfer?.files ?? [])]);
  }, on);

  text.value = draft.text;
  name.value = draft.name;
  showKind();
  showPictures();
  text.focus();
}

type PostResult = { ok: true; number: number; url: string } | { ok: false; busy: boolean };

async function post(payload: ReportPayload): Promise<PostResult> {
  if (!REPORT_ENDPOINT) return { ok: false, busy: false };
  try {
    const response = await fetch(REPORT_ENDPOINT, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(60_000),
    });
    const answer = await response.json().catch(() => ({})) as { number?: unknown; url?: unknown };
    if (response.ok && typeof answer.number === 'number' && typeof answer.url === 'string') {
      return { ok: true, number: answer.number, url: answer.url };
    }
    return { ok: false, busy: response.status === 429 };
  } catch {
    return { ok: false, busy: false };
  }
}

function reportContext(): ReportContext {
  const touch = matchMedia('(pointer: coarse)').matches;
  return {
    url: location.href,
    view: new URLSearchParams(location.search).get('view') ?? 'title',
    version: String(import.meta.env.VITE_GIT_SHA || 'dev').slice(0, 12),
    userAgent: navigator.userAgent,
    screen: `${innerWidth}×${innerHeight}, pixel ratio ${Math.round(devicePixelRatio * 100) / 100}${touch ? ', touch' : ''}`,
    language: `${language()} (browser ${navigator.language})`,
    errors: errors.recent(),
  };
}

/** a picture scaled to the sending size, as a JPEG (a see-through PNG gets white behind it) */
function drawPicture(source: CanvasImageSource, width: number, height: number): Picture | null {
  if (!width || !height) return null;
  const size = fitWithin(width, height);
  const canvas = document.createElement('canvas');
  canvas.width = size.width;
  canvas.height = size.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, size.width, size.height);
  ctx.drawImage(source, 0, 0, size.width, size.height);
  const url = canvas.toDataURL('image/jpeg', 0.86);
  const image = imageFromDataUrl(url);
  return image ? { image, url } : null;
}

async function pictureFrom(blob: Blob): Promise<Picture | null> {
  if (!blob.type.startsWith('image/')) return null;
  try {
    const bitmap = await createImageBitmap(blob);
    const picture = drawPicture(bitmap, bitmap.width, bitmap.height);
    bitmap.close();
    return picture;
  } catch {
    return null;
  }
}

/** screen capture of this tab is offered on computers (phones have no such API; they choose a saved screenshot) */
function canCapture(): boolean {
  return typeof navigator.mediaDevices?.getDisplayMedia === 'function' && !matchMedia('(pointer: coarse)').matches;
}

/**
 * One frame of this tab, taken with the sheet and the tag out of the way. The browser asks first which tab to share
 * (this one is offered first); a refusal rejects, and the sheet says the capture failed.
 */
async function captureTab(sheet: HTMLElement): Promise<Picture | null> {
  const options = {
    video: { displaySurface: 'browser' }, audio: false,
    preferCurrentTab: true, selfBrowserSurface: 'include', surfaceSwitching: 'exclude',
  };
  const stream = await navigator.mediaDevices.getDisplayMedia(options as DisplayMediaStreamOptions);
  const tag = document.querySelector<HTMLElement>('.report-tag');
  try {
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.srcObject = stream;
    await video.play();
    sheet.style.visibility = 'hidden';
    if (tag) tag.style.visibility = 'hidden';
    // the tab repaints without the sheet, and the stream catches up with it
    await new Promise((resolve) => setTimeout(resolve, 450));
    return drawPicture(video, video.videoWidth, video.videoHeight);
  } finally {
    sheet.style.visibility = '';
    if (tag) tag.style.visibility = '';
    for (const track of stream.getTracks()) track.stop();
  }
}
