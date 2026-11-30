/**
 * Player reports (#412): the rules behind the Report button (src/ui/reportButton.ts), kept apart from the page so they
 * can be tested. A report is a bug or a suggestion, a text, up to three pictures and a few facts about the game and
 * the browser. It is sent as JSON to the report relay (tools/report-relay), which opens a GitHub issue from it.
 */

export type ReportKind = 'bug' | 'idea';

/** a picture as the relay takes it: base64 without the `data:` prefix */
export interface ReportImage { readonly type: 'image/jpeg' | 'image/png'; readonly data: string }

export interface ReportContext {
  readonly url: string;
  readonly view: string;
  readonly version: string;
  readonly userAgent: string;
  readonly screen: string;
  readonly language: string;
  readonly errors: readonly string[];
}

export interface ReportPayload {
  readonly kind: ReportKind;
  readonly text: string;
  readonly name: string;
  readonly images: readonly ReportImage[];
  readonly context: ReportContext;
}

export const MAX_IMAGES = 3;
export const MAX_TEXT = 4000;
export const MAX_NAME = 40;
/** the longest side of a sent picture; a bigger screenshot is scaled down */
export const MAX_IMAGE_SIDE = 1600;
/** the most errors from the console that go with a report */
export const MAX_ERRORS = 12;
/** the GitHub repository a report lands in (also the fallback "open an issue" page) */
export const REPORT_REPO = 'mellortini/sword-and-sandsals';

/** the deployed relay (tools/report-relay/README.md); without one, reports open GitHub's new-issue form instead */
const DEPLOYED_RELAY = 'https://folded-glory-reports.mateuszmalekto.workers.dev';
/** the relay's address: `VITE_REPORT_URL` at build time (a local relay while testing), else the deployed one */
export const REPORT_ENDPOINT: string = (import.meta.env?.VITE_REPORT_URL as string | undefined) || DEPLOYED_RELAY;

/** developer views (and their reference screenshots) go without the button */
const DEV_VIEWS = new Set(['wardrobe', 'lineup', 'faces', 'anim', 'strip']);

/** whether the Report button belongs on a page opened with these address parameters */
export function reportButtonShown(params: URLSearchParams): boolean {
  if (params.has('shot') || params.get('report') === '0') return false;
  return !DEV_VIEWS.has(params.get('view') ?? 'title');
}

/** the size a picture is sent at: as is, or scaled down so its longer side is `max` */
export function fitWithin(width: number, height: number, max = MAX_IMAGE_SIDE): { width: number; height: number } {
  const scale = Math.min(1, max / Math.max(width, height, 1));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

/** what keeps a draft from being sent, or null when it can go */
export function reportProblem(text: string): 'report.needText' | 'report.tooLong' | null {
  const trimmed = text.trim();
  if (trimmed.length < 3) return 'report.needText';
  if (trimmed.length > MAX_TEXT) return 'report.tooLong';
  return null;
}

/** a `data:` URL split into what the relay takes, or null for anything but a JPEG or PNG */
export function imageFromDataUrl(url: string): ReportImage | null {
  const match = /^data:(image\/(?:jpeg|png));base64,([A-Za-z0-9+/=]+)$/.exec(url);
  return match ? { type: match[1] as ReportImage['type'], data: match[2] } : null;
}

/** keeps the last `MAX_ERRORS` console errors, newest last, each cut to one short line */
export class ErrorLog {
  private readonly lines: string[] = [];

  add(message: string) {
    const line = message.replace(/\s+/g, ' ').trim().slice(0, 300);
    if (!line) return;
    this.lines.push(line);
    if (this.lines.length > MAX_ERRORS) this.lines.shift();
  }

  recent(): readonly string[] {
    return [...this.lines];
  }
}

/** one line for a thrown value, an error event's message or console.error's arguments */
export function errorText(parts: readonly unknown[]): string {
  return parts.map((part) => {
    if (part instanceof Error) return `${part.name}: ${part.message}`;
    if (typeof part === 'string') return part;
    try {
      return JSON.stringify(part);
    } catch {
      return String(part);
    }
  }).join(' ');
}

export function buildPayload(kind: ReportKind, text: string, name: string, images: readonly ReportImage[],
  context: ReportContext): ReportPayload {
  return {
    kind,
    text: text.trim().slice(0, MAX_TEXT),
    name: name.trim().slice(0, MAX_NAME),
    images: images.slice(0, MAX_IMAGES),
    context: { ...context, errors: context.errors.slice(-MAX_ERRORS) },
  };
}

/**
 * A "new issue" page on GitHub with the report filled in, for when the relay can't be reached. Pictures can't travel
 * in a link, so the page asks for them to be pasted there.
 */
export function issueFallbackUrl(payload: ReportPayload): string {
  const firstLine = payload.text.split('\n')[0].slice(0, 70);
  const title = `[${payload.kind === 'bug' ? 'Bug' : 'Idea'}] ${firstLine}`;
  const facts = [
    `Page: ${payload.context.url}`,
    `Version: ${payload.context.version}`,
    `Browser: ${payload.context.userAgent}`,
    `Screen: ${payload.context.screen}`,
  ].join('\n');
  const pictures = payload.images.length ? '\n\n_(paste the screenshot here)_' : '';
  const body = `${payload.text.slice(0, 2500)}${pictures}\n\n<details><summary>Game info</summary>\n\n\`\`\`\n${facts}\n\`\`\`\n</details>`;
  const labels = ['player-report', payload.kind === 'bug' ? 'bug' : 'enhancement'].join(',');
  const query = new URLSearchParams({ title, body, labels });
  return `https://github.com/${REPORT_REPO}/issues/new?${query}`;
}
