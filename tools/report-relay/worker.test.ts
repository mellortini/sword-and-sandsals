import { afterEach, describe, expect, it, vi } from 'vitest';
import { handle, issueBody, issueTitle, originAllowed, parseReport } from './worker';
import type { Env } from './worker';

const JPEG = '/9j/4AAQSkZJRgABAQAAAQABAAD';
const PAGE = 'https://mellortini.github.io';

const report = (extra: Record<string, unknown> = {}) => ({
  kind: 'bug',
  text: 'The shop door does not open\nI clicked it twice. @someone said the same.',
  name: 'Fredi',
  images: [{ type: 'image/jpeg', data: JPEG }],
  context: {
    url: `${PAGE}/sword-and-sandsals/?view=town`, view: 'town', version: 'dde535e0123', userAgent: 'Test | Browser',
    screen: '1280×720 @1x', language: 'en (browser pl-PL)', errors: ['TypeError: x is undefined'],
  },
  ...extra,
});

const post = (body: unknown, origin = PAGE) => new Request('https://relay.test/', {
  method: 'POST', headers: { origin, 'content-type': 'application/json' }, body: JSON.stringify(body),
});

const env: Env = { GITHUB_TOKEN: 'test-token', REPO: 'owner/game', MEDIA_BRANCH: 'player-reports' };

/** a stand-in for GitHub: answers each call in turn and remembers what was asked */
function fakeGitHub(...answers: [number, unknown][]) {
  const calls: { url: string; method: string; body: Record<string, unknown> }[] = [];
  vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit) => {
    calls.push({ url, method: init.method!, body: JSON.parse(init.body as string) });
    const [status, answer] = answers.shift() ?? [500, {}];
    return new Response(JSON.stringify(answer), { status });
  }));
  return calls;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('the report relay (#412)', () => {
  it('lets the game on GitHub Pages and local test servers send, and no other page', () => {
    expect(originAllowed(PAGE, PAGE)).toBe(true);
    expect(originAllowed('http://localhost:5180', PAGE)).toBe(true);
    expect(originAllowed('http://127.0.0.1:4173', PAGE)).toBe(true);
    expect(originAllowed('https://evil.example', PAGE)).toBe(false);
    expect(originAllowed('https://mellortini.github.io.evil.example', PAGE)).toBe(false);
  });

  it('answers the browser\'s preflight for the game only', async () => {
    const ok = await handle(new Request('https://relay.test/', { method: 'OPTIONS', headers: { origin: PAGE } }), env);
    expect(ok.status).toBe(204);
    expect(ok.headers.get('access-control-allow-origin')).toBe(PAGE);
    const no = await handle(new Request('https://relay.test/', { method: 'OPTIONS', headers: { origin: 'https://evil.example' } }), env);
    expect(no.status).toBe(403);
    expect(no.headers.get('access-control-allow-origin')).toBeNull();
  });

  it('saves the picture on its branch, then opens a labelled issue that shows it', async () => {
    const calls = fakeGitHub([201, {}], [201, { number: 77, html_url: 'https://github.com/owner/game/issues/77' }]);
    const response = await handle(post(report()), env);
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ ok: true, number: 77, url: 'https://github.com/owner/game/issues/77' });

    const [save, open] = calls;
    expect(save.method).toBe('PUT');
    expect(save.url).toMatch(/^https:\/\/api\.github\.com\/repos\/owner\/game\/contents\/reports\/\d{4}-\d{2}\/[\w-]+-1\.jpg$/);
    expect(save.body).toMatchObject({ content: JPEG, branch: 'player-reports' });
    const path = save.url.split('/contents/')[1];

    expect(open.method).toBe('POST');
    expect(open.url).toBe('https://api.github.com/repos/owner/game/issues');
    expect(open.body.title).toBe('[Bug] The shop door does not open');
    expect(open.body.labels).toEqual(['player-report', 'bug']);
    const body = open.body.body as string;
    expect(body).toContain(`![picture 1](https://raw.githubusercontent.com/owner/game/player-reports/${path})`);
    expect(body).toContain('by **Fredi**');
    expect(body).toContain('@​someone');
    expect(body).toContain('[`dde535e`](https://github.com/owner/game/commit/dde535e0123)');
    expect(body).toContain('Test \\| Browser');
    expect(body).toContain('TypeError: x is undefined');
  });

  it('still opens the issue when a picture cannot be saved', async () => {
    const calls = fakeGitHub([422, { message: 'nope' }], [201, { number: 5, html_url: 'u' }]);
    const response = await handle(post(report({ kind: 'idea' })), env);
    expect(response.status).toBe(201);
    expect(calls[1].body.labels).toEqual(['player-report', 'enhancement']);
    expect(calls[1].body.body).toContain('picture 1 could not be saved');
  });

  it('tries a picture again when two reports clash on the branch', async () => {
    vi.useFakeTimers();
    const calls = fakeGitHub([409, {}], [201, {}], [201, { number: 6, html_url: 'u' }]);
    const answer = handle(post(report()), env);
    await vi.runAllTimersAsync();
    expect((await answer).status).toBe(201);
    expect(calls.map((c) => c.method)).toEqual(['PUT', 'PUT', 'POST']);
    vi.useRealTimers();
  });

  it('turns away what is not a report, other pages and too many reports', async () => {
    const calls = fakeGitHub();
    expect((await handle(post(report({ text: ' ' })), env)).status).toBe(400);
    expect((await handle(post(report({ kind: 'rant' })), env)).status).toBe(400);
    expect((await handle(post(report({ images: [{ type: 'image/jpeg', data: 'PHN2Zz4=' }] })), env)).status).toBe(400);
    expect((await handle(post(report(), 'https://evil.example'), env)).status).toBe(403);
    const limited = { ...env, LIMITER: { limit: async () => ({ success: false }) } };
    expect((await handle(post(report()), limited)).status).toBe(429);
    expect(calls).toHaveLength(0);
  });

  it('says so when GitHub refuses the issue', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    fakeGitHub([201, {}], [401, { message: 'Bad credentials' }]);
    expect((await handle(post(report()), env)).status).toBe(502);
  });

  it('cuts the title to one short line and keeps unknown fields out', () => {
    const long = parseReport(report({ text: `\n  ${'a'.repeat(100)}\nmore`, extra: 'ignored' }));
    expect(issueTitle(long)).toBe(`[Bug] ${'a'.repeat(71)}…`);
    expect(Object.keys(long)).toEqual(['kind', 'text', 'name', 'images', 'context', 'errors']);
    const plain = issueBody({ ...long, name: '', images: [], errors: [] }, [], 'owner/game');
    expect(plain).toContain('by a player');
    expect(plain).not.toContain('### Pictures');
    expect(plain).not.toContain('Recent errors');
  });
});
