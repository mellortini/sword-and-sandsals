/**
 * Report relay (#412): a Cloudflare Worker between the game's Report button (src/ui/reportButton.ts) and GitHub.
 * The game is a static page and can't keep a token, so the relay does (secret GITHUB_TOKEN: fine-grained, this
 * repository only, Issues + Contents read and write). For each report it saves the pictures on the `player-reports`
 * branch (no history shared with main, no CI) and opens an issue labelled `player-report` and `bug` / `enhancement`.
 * Setup and deploy: README.md next to this file. Tests: worker.test.ts (run by `npm test`).
 */

export interface Env {
  GITHUB_TOKEN?: string;
  /** owner/name of the repository the issues go to */
  REPO?: string;
  /** branch the pictures are saved on */
  MEDIA_BRANCH?: string;
  /** comma-separated page origins allowed to send; localhost is always allowed (testing) */
  ALLOWED_ORIGINS?: string;
  /** GitHub's API address (a stand-in while testing) */
  GITHUB_API?: string;
  /** Cloudflare's rate limiter (wrangler.toml); missing in tests and plain local runs */
  LIMITER?: { limit(options: { key: string }): Promise<{ success: boolean }> };
}

export type Kind = 'bug' | 'idea';
interface Picture { type: 'image/jpeg' | 'image/png'; data: string }
export interface Report {
  kind: Kind;
  text: string;
  name: string;
  images: Picture[];
  context: Record<(typeof CONTEXT_FIELDS)[number], string>;
  errors: string[];
}

const DEFAULT_REPO = 'mellortini/sword-and-sandsals';
const DEFAULT_BRANCH = 'player-reports';
const DEFAULT_ORIGINS = 'https://mellortini.github.io';
const MAX_TEXT = 4000;
const MAX_NAME = 40;
const MAX_IMAGES = 3;
/** base64 characters of one picture (about 3 MB); the game sends ~0.2–0.6 MB */
const MAX_IMAGE_CHARS = 4_000_000;
const MAX_BODY_BYTES = 14_000_000;
const MAX_ERRORS = 12;
const CONTEXT_FIELDS = ['url', 'view', 'version', 'userAgent', 'screen', 'language'] as const;
/** how each picture type starts in base64 (JPEG FF D8 FF, PNG 89 50 4E 47) */
const MAGIC: Record<Picture['type'], string> = { 'image/jpeg': '/9j/', 'image/png': 'iVBORw0KGgo' };

export default { fetch: handle };

export async function handle(request: Request, env: Env): Promise<Response> {
  const origin = request.headers.get('origin') ?? '';
  const allowed = originAllowed(origin, env.ALLOWED_ORIGINS ?? DEFAULT_ORIGINS);
  const cors: Record<string, string> = allowed ? { 'access-control-allow-origin': origin, vary: 'origin' } : { vary: 'origin' };

  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: allowed ? 204 : 403,
      headers: { ...cors, 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400' },
    });
  }
  if (request.method === 'GET') return json({ ok: true, service: 'Folded Glory report relay' }, 200, cors);
  if (request.method !== 'POST') return json({ error: 'Only POST is taken.' }, 405, cors);
  if (!allowed) return json({ error: 'This page may not send reports.' }, 403, cors);
  if (env.LIMITER) {
    const { success } = await env.LIMITER.limit({ key: request.headers.get('cf-connecting-ip') ?? 'unknown' });
    if (!success) return json({ error: 'Too many reports, try again in a minute.' }, 429, cors);
  }
  if (Number(request.headers.get('content-length') ?? 0) > MAX_BODY_BYTES) return json({ error: 'The report is too big.' }, 413, cors);

  let report: Report;
  try {
    report = parseReport(await request.json());
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : 'Not a report.' }, 400, cors);
  }
  if (!env.GITHUB_TOKEN) return json({ error: 'The relay has no GitHub token yet.' }, 500, cors);
  try {
    const issue = await fileReport(report, env, new Date());
    return json({ ok: true, number: issue.number, url: issue.html_url }, 201, cors);
  } catch (error) {
    console.error('Filing the report failed:', error instanceof Error ? error.message : error);
    return json({ error: 'GitHub did not take the report.' }, 502, cors);
  }
}

export function originAllowed(origin: string, list: string): boolean {
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return true;
  return list.split(',').map((s) => s.trim()).filter(Boolean).includes(origin);
}

/** a report from the game's JSON, cut to size; throws with a reason for anything that isn't one */
export function parseReport(input: unknown): Report {
  if (!input || typeof input !== 'object') throw new Error('Not a report.');
  const raw = input as Record<string, unknown>;
  if (raw.kind !== 'bug' && raw.kind !== 'idea') throw new Error('A report is a bug or an idea.');
  const text = typeof raw.text === 'string' ? raw.text.trim() : '';
  if (text.length < 3) throw new Error('The report has no text.');
  if (text.length > MAX_TEXT) throw new Error('The text is too long.');
  const name = typeof raw.name === 'string' ? oneLine(raw.name).slice(0, MAX_NAME) : '';

  const rawImages = Array.isArray(raw.images) ? raw.images : [];
  if (rawImages.length > MAX_IMAGES) throw new Error('Too many pictures.');
  const images = rawImages.map((image): Picture => {
    const { type, data } = (image ?? {}) as Record<string, unknown>;
    if ((type !== 'image/jpeg' && type !== 'image/png') || typeof data !== 'string') throw new Error('A picture is not a JPEG or PNG.');
    if (data.length > MAX_IMAGE_CHARS) throw new Error('A picture is too big.');
    if (!data.startsWith(MAGIC[type]) || !/^[A-Za-z0-9+/]+={0,2}$/.test(data)) throw new Error('A picture is broken.');
    return { type, data };
  });

  const rawContext = (raw.context && typeof raw.context === 'object' ? raw.context : {}) as Record<string, unknown>;
  const context = Object.fromEntries(CONTEXT_FIELDS.map((field) => {
    const value = rawContext[field];
    return [field, typeof value === 'string' ? oneLine(value).slice(0, 400) : ''];
  })) as Report['context'];
  const errors = (Array.isArray(rawContext.errors) ? rawContext.errors : [])
    .filter((e): e is string => typeof e === 'string').slice(-MAX_ERRORS).map((e) => oneLine(e).slice(0, 300));
  return { kind: raw.kind, text, name, images, context, errors };
}

interface Issue { number: number; html_url: string }

/** saves the pictures, then opens the issue; a picture that can't be saved is mentioned instead */
export async function fileReport(report: Report, env: Env, now: Date): Promise<Issue> {
  const repo = env.REPO ?? DEFAULT_REPO;
  const branch = env.MEDIA_BRANCH ?? DEFAULT_BRANCH;
  const stamp = now.toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15);
  const id = `${stamp}-${Math.random().toString(36).slice(2, 6)}`;
  const folder = `reports/${now.toISOString().slice(0, 7)}`;

  const pictures: (string | null)[] = [];
  // one after another: each save is a commit on the branch, and two at once would clash
  for (const [i, image] of report.images.entries()) {
    const path = `${folder}/${id}-${i + 1}.${image.type === 'image/png' ? 'png' : 'jpg'}`;
    try {
      await github(env, 'PUT', `/repos/${repo}/contents/${path}`, { message: `Report ${id}: picture ${i + 1}`, content: image.data, branch }, 1);
      pictures.push(`https://raw.githubusercontent.com/${repo}/${branch}/${path}`);
    } catch (error) {
      console.error('Saving a picture failed:', error instanceof Error ? error.message : error);
      pictures.push(null);
    }
  }
  return await github(env, 'POST', `/repos/${repo}/issues`, {
    title: issueTitle(report),
    body: issueBody(report, pictures, repo),
    labels: ['player-report', report.kind === 'bug' ? 'bug' : 'enhancement'],
  }, 0) as Issue;
}

export function issueTitle(report: Pick<Report, 'kind' | 'text'>): string {
  const first = oneLine(report.text.split('\n').find((line) => line.trim()) ?? report.text);
  const short = first.length > 72 ? `${first.slice(0, 71).trimEnd()}…` : first;
  return `[${report.kind === 'bug' ? 'Bug' : 'Idea'}] ${quiet(short)}`;
}

export function issueBody(report: Report, pictures: readonly (string | null)[], repo: string): string {
  const who = report.name ? `**${quiet(report.name.replace(/[*_`[\]]/g, ''))}**` : 'a player';
  const lines = [`${report.kind === 'bug' ? '🐞 **Bug**' : '💡 **Suggestion**'} reported in the game by ${who}.`, '', quiet(report.text), ''];
  if (pictures.length) {
    lines.push('### Pictures', '');
    pictures.forEach((url, i) => lines.push(url ? `![picture ${i + 1}](${url})` : `_(picture ${i + 1} could not be saved)_`, ''));
  }
  const version = report.context.version;
  const versionCell = /^[0-9a-f]{7,40}$/.test(version) ? `[\`${version.slice(0, 7)}\`](https://github.com/${repo}/commit/${version})` : cell(version);
  lines.push(
    '<details><summary>Game info</summary>', '',
    '| | |', '|---|---|',
    `| Page | ${cell(report.context.url)} |`,
    `| View | ${cell(report.context.view)} |`,
    `| Version | ${versionCell} |`,
    `| Browser | ${cell(report.context.userAgent)} |`,
    `| Screen | ${cell(report.context.screen)} |`,
    `| Language | ${cell(report.context.language)} |`,
    '',
  );
  if (report.errors.length) lines.push('Recent errors in the console:', '', '~~~', ...report.errors.map((e) => e.replace(/~~~/g, '~ ~ ~')), '~~~', '');
  lines.push('</details>', '', '<sub>Sent with the Report button in the game (#412).</sub>');
  return lines.join('\n');
}

const oneLine = (s: string) => s.replace(/\s+/g, ' ').trim();
/** keeps an @name in a player's text from pinging a GitHub user */
const quiet = (s: string) => s.replace(/@(?=[\w-])/g, '@​');
const cell = (s: string) => (s ? quiet(s).replace(/\|/g, '\\|') : '—');

class GitHubError extends Error {
  constructor(readonly status: number, detail: string) {
    super(`GitHub answered ${status}: ${detail.slice(0, 200)}`);
  }
}

/** one GitHub API call; a clash on the branch (409) or a hiccup (5xx) is tried again `retries` times */
async function github(env: Env, method: string, path: string, body: unknown, retries: number): Promise<unknown> {
  for (let attempt = 0; ; attempt++) {
    const response = await fetch(`${env.GITHUB_API ?? 'https://api.github.com'}${path}`, {
      method,
      headers: {
        authorization: `Bearer ${env.GITHUB_TOKEN}`,
        accept: 'application/vnd.github+json',
        'x-github-api-version': '2022-11-28',
        'user-agent': 'folded-glory-report-relay',
        'content-type': 'application/json',
      },
      body: JSON.stringify(body),
    });
    if (response.ok) return await response.json();
    const again = (response.status === 409 || response.status >= 500) && attempt < retries;
    if (!again) throw new GitHubError(response.status, await response.text());
    await new Promise((resolve) => setTimeout(resolve, 600));
  }
}

function json(value: unknown, status: number, headers: Record<string, string>): Response {
  return new Response(JSON.stringify(value), { status, headers: { ...headers, 'content-type': 'application/json; charset=utf-8' } });
}
