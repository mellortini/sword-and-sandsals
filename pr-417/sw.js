/* global self, caches, fetch, Response, URL */
/*
 * Folded Glory's service worker (#82): the game keeps working offline once played.
 * - pages (navigations): the network first, the cached page when offline;
 * - everything else of this site (scripts, pictures, sounds): served from the cache at once and refreshed behind it
 *   (stale-while-revalidate), so a new deploy shows up on the next load.
 * PR previews live in sub-folders (`pr-<n>/`) of the same site: they are left alone.
 */
const CACHE = 'folded-glory-v1';
const SCOPE = new URL(self.registration.scope);

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key !== CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== SCOPE.origin || !url.pathname.startsWith(SCOPE.pathname)) return;
  if (/^pr-\d+\//.test(url.pathname.slice(SCOPE.pathname.length))) return;
  event.respondWith(request.mode === 'navigate' ? networkFirst(request) : staleWhileRevalidate(event, request));
});

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch {
    return (await cache.match(request, { ignoreSearch: true })) ?? (await cache.match(SCOPE.href)) ?? Response.error();
  }
}

async function staleWhileRevalidate(event, request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request);
  const fresh = fetch(request).then((response) => {
    if (response.ok && response.status !== 206) cache.put(request, response.clone());
    return response;
  }).catch(() => cached ?? Response.error());
  if (cached) {
    event.waitUntil(fresh.catch(() => undefined));
    return cached;
  }
  return fresh;
}
