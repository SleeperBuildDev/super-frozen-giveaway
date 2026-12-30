export const APP_BUILD_ID: string =
  typeof __APP_BUILD_ID__ !== 'undefined' ? __APP_BUILD_ID__ : 'dev';

const RELOADED_BUILD_SESSION_KEY = 'sf_reloaded_build';
const POLL_INTERVAL_MS = 90_000;

interface VersionManifest {
  buildId?: string;
  builtAt?: string;
}

let initialized = false;
let hardRefreshPaused = false;
let checkInFlight = false;
let teardownFn: (() => void) | null = null;

/**
 * Pause or resume automatic background hard-refresh checks (e.g. pause during
 * `final10` and `roulette` so a background check never interrupts an active clash!).
 */
export function setHardRefreshPaused(paused: boolean): void {
  hardRefreshPaused = paused;
}

function getVersionUrl(): string {
  const baseUrl = import.meta.env.BASE_URL || '/';
  const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  return `${normalizedBase}version.json?nocache=${Date.now()}`;
}

function stripTempCacheBustParam(): void {
  if (typeof window === 'undefined') return;
  try {
    const url = new URL(window.location.href);
    if (!url.searchParams.has('_v')) return;
    url.searchParams.delete('_v');
    const cleanRelative = `${url.pathname}${url.search}${url.hash}`;
    window.history.replaceState(window.history.state, '', cleanRelative);
  } catch {
    // Ignore history restrictions in sandboxed frames
  }
}

function readReloadedBuild(): string | null {
  try {
    return window.sessionStorage.getItem(RELOADED_BUILD_SESSION_KEY);
  } catch {
    return null;
  }
}

function writeReloadedBuild(buildId: string): void {
  try {
    window.sessionStorage.setItem(RELOADED_BUILD_SESSION_KEY, buildId);
  } catch {
    // Ignore storage restrictions
  }
}

function clearReloadedBuild(): void {
  try {
    window.sessionStorage.removeItem(RELOADED_BUILD_SESSION_KEY);
  } catch {
    // Ignore storage restrictions
  }
}

async function purgeCachesBestEffort(): Promise<void> {
  const tasks: Array<Promise<unknown>> = [];

  if (typeof window !== 'undefined' && 'caches' in window && window.caches) {
    tasks.push(
      window.caches
        .keys()
        .then((keys) => Promise.allSettled(keys.map((k) => window.caches.delete(k))))
        .catch(() => undefined),
    );
  }

  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator && navigator.serviceWorker) {
    tasks.push(
      navigator.serviceWorker
        .getRegistrations()
        .then((regs) => Promise.allSettled(regs.map((r) => r.unregister())))
        .catch(() => undefined),
    );
  }

  if (tasks.length === 0) return;

  // Cap cleanup wait so a slow WebView storage API never delays hard reload
  await Promise.race([
    Promise.allSettled(tasks),
    new Promise<void>((resolve) => window.setTimeout(resolve, 500)),
  ]);
}

/**
 * Checks `version.json?nocache=...` against the embedded `APP_BUILD_ID`.
 * If a newer build is live, purges browser caches and forces a true cache-bypassing
 * hard reload (`window.location.replace` with `_v=<buildId>`), guarded against loops via sessionStorage.
 * Returns `true` if a reload was initiated.
 */
export async function checkForLatestBuildNow(): Promise<boolean> {
  if (typeof window === 'undefined' || hardRefreshPaused || checkInFlight) {
    return false;
  }

  checkInFlight = true;
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 5000);

  try {
    const res = await fetch(getVersionUrl(), {
      cache: 'no-store',
      headers: {
        'Cache-Control': 'no-cache',
        Pragma: 'no-cache',
      },
      signal: controller.signal,
    });
    if (!res.ok) return false;

    const remote = (await res.json()) as VersionManifest;
    const remoteBuildId = typeof remote?.buildId === 'string' ? remote.buildId.trim() : '';
    if (!remoteBuildId) return false;

    if (remoteBuildId === APP_BUILD_ID) {
      // Running latest build — clear reload guard so future deploys can trigger cleanly
      clearReloadedBuild();
      return false;
    }

    // Loop-safety guard: never repeatedly reload for the same remote buildId in one tab session
    if (readReloadedBuild() === remoteBuildId) {
      return false;
    }

    writeReloadedBuild(remoteBuildId);
    await purgeCachesBestEffort();

    const nextUrl = new URL(window.location.href);
    nextUrl.searchParams.set('_v', remoteBuildId);
    window.location.replace(nextUrl.toString());
    return true;
  } catch {
    return false;
  } finally {
    window.clearTimeout(timeoutId);
    checkInFlight = false;
  }
}

/**
 * Initializes automatic cache-busting hard-refresh protection:
 * - Strips temporary `?_v=` query param on boot (preserving `?admin=1` and all other params)
 * - Immediately checks `version.json` on startup
 * - Re-checks on `pageshow` (bfcache restore), `visibilitychange` (tab wake), and every 90s while visible
 */
export function initAutoHardRefresh(): () => void {
  if (typeof window === 'undefined') {
    return () => undefined;
  }

  if (initialized && teardownFn) {
    return teardownFn;
  }
  initialized = true;

  stripTempCacheBustParam();
  void checkForLatestBuildNow();

  const onPageShow = (event: PageTransitionEvent) => {
    if (event.persisted) {
      void checkForLatestBuildNow();
    }
  };

  const onVisibilityChange = () => {
    if (!document.hidden && !hardRefreshPaused) {
      void checkForLatestBuildNow();
    }
  };

  window.addEventListener('pageshow', onPageShow);
  document.addEventListener('visibilitychange', onVisibilityChange);

  const intervalId = window.setInterval(() => {
    if (!document.hidden && !hardRefreshPaused) {
      void checkForLatestBuildNow();
    }
  }, POLL_INTERVAL_MS);

  teardownFn = () => {
    window.removeEventListener('pageshow', onPageShow);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    window.clearInterval(intervalId);
    initialized = false;
    teardownFn = null;
  };

  return teardownFn;
}
