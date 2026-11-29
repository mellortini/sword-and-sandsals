/**
 * The installable game (#82): the service worker (assets/sw.js) is registered on the published site only, not in
 * development and not in a PR preview (`/pr-<n>/`), which would otherwise cache a build that is about to change.
 */
export function registerServiceWorker(base = import.meta.env.BASE_URL, production = import.meta.env.PROD): boolean {
  if (!production || /\/pr-\d+\/$/.test(base) || !('serviceWorker' in navigator)) return false;
  navigator.serviceWorker.register(`${base}sw.js`, { scope: base }).catch((err) => console.warn('service worker', err));
  return true;
}
