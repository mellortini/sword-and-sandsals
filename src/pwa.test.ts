import { describe, expect, it } from 'vitest';
import manifest from '../assets/manifest.webmanifest?raw';
import { registerServiceWorker } from './pwa';

describe('the installable game (#82)', () => {
  it('has a manifest relative to its own folder, so it works at the site root and under a base path', () => {
    const m = JSON.parse(manifest) as { start_url: string; scope: string; icons: { src: string; sizes: string }[] };
    expect(m.start_url).toBe('.');
    expect(m.scope).toBe('.');
    expect(m.icons.map((i) => i.sizes)).toEqual(['192x192', '512x512']);
    for (const icon of m.icons) expect(icon.src.startsWith('/')).toBe(false);
  });

  it('registers the service worker on the published site only', () => {
    expect(registerServiceWorker('/', false)).toBe(false);
    expect(registerServiceWorker('/sword-and-sandsals/pr-12/', true)).toBe(false);
  });
});
