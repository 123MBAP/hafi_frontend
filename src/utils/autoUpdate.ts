/**
 * Keeps open tabs on the latest deploy without asking the user to reload.
 *
 * - In the background (production only) we compare the live index.html with the one this tab
 *   loaded. When a new deploy is found, the next page change does a full reload, so the user
 *   lands on the new version without losing anything typed on the current page.
 * - If a page's code fails to load because a deploy removed the old files, we reload at once.
 *
 * A reload is skipped if one happened in the last 20 seconds, so a broken deploy can't loop.
 */

const RELOAD_KEY = 'hafi:update-reload-at';
const RELOAD_GUARD_MS = 20_000;
const CHECK_INTERVAL_MS = 5 * 60_000;

let updateReady = false;

const entryScriptOf = (doc: Document) =>
  doc.querySelector('script[type="module"][src]')?.getAttribute('src') ?? null;

/** True when a reload hasn't just happened, so reloading now can't cause a loop. */
export function canAutoReload(): boolean {
  try {
    const last = Number(sessionStorage.getItem(RELOAD_KEY) || 0);
    return Date.now() - last > RELOAD_GUARD_MS;
  } catch {
    return true;
  }
}

/** Reloads the page to pick up a new version. Returns false if it reloaded too recently. */
export function reloadForUpdate(): boolean {
  if (!canAutoReload()) return false;
  try {
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  } catch {
    // storage unavailable: still reload
  }
  window.location.reload();
  return true;
}

async function checkForNewVersion(currentEntry: string) {
  if (updateReady) return;
  try {
    const res = await fetch(`/?_v=${Date.now()}`, { cache: 'no-store', headers: { Accept: 'text/html' } });
    if (!res.ok) return;
    const html = await res.text();
    const liveEntry = entryScriptOf(new DOMParser().parseFromString(html, 'text/html'));
    if (liveEntry && liveEntry !== currentEntry) updateReady = true;
  } catch {
    // offline or network error: try again next time
  }
}

/** Call once at startup. */
export function startAutoUpdate() {
  // Vite fires this when a lazily loaded page's files are missing (old deploy removed them).
  window.addEventListener('vite:preloadError', event => {
    if (reloadForUpdate()) event.preventDefault();
  });

  if (!import.meta.env.PROD) return;
  const currentEntry = entryScriptOf(document);
  if (!currentEntry) return;

  const check = () => {
    if (!document.hidden) void checkForNewVersion(currentEntry);
  };
  setInterval(check, CHECK_INTERVAL_MS);
  document.addEventListener('visibilitychange', check);
}

/** Call on every route change: reloads into the new version if one is ready. */
export function reloadIfUpdateReady() {
  if (updateReady) reloadForUpdate();
}
