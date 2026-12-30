import { computeSha256Hex } from './fairness.ts';

// SHA-256 digest of organizer preview PIN (never embed plaintext PIN in source or bundle)
const ADMIN_PIN_SHA256 =
  '3d87e42659744a7625a2ae3f8b9d744a34259de8766bfb89bad5172c7b773d3b';

let cachedServerTimeOffsetMs = 0;

export function getCachedServerTimeOffsetMs(): number {
  return cachedServerTimeOffsetMs;
}

export function getSyncedNowMs(): number {
  return Date.now() + cachedServerTimeOffsetMs;
}

async function fetchSameOriginDateOffsetMs(): Promise<number | null> {
  if (typeof window === 'undefined') return null;
  const baseUrl = import.meta.env.BASE_URL || '/';
  const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  const url = `${normalizedBase}assets/super-frozen-logo.png?ts=${Date.now()}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3000);
  try {
    const t0 = Date.now();
    const res = await fetch(url, {
      method: 'HEAD',
      cache: 'no-store',
      signal: controller.signal,
    });
    const t1 = Date.now();
    const dateHeader = res.headers.get('date');
    if (!dateHeader) return null;
    const serverMs = Date.parse(dateHeader);
    if (Number.isNaN(serverMs)) return null;
    const halfRtt = Math.round((t1 - t0) / 2);
    return serverMs + halfRtt - t1;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchJsonTimeOffsetMs(
  url: string,
  extractor: (data: Record<string, unknown>) => number | null,
): Promise<number | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3000);
  try {
    const t0 = Date.now();
    const res = await fetch(url, { cache: 'no-store', signal: controller.signal });
    const t1 = Date.now();
    if (!res.ok) return null;
    const data = (await res.json()) as Record<string, unknown>;
    const serverMs = extractor(data);
    if (serverMs === null || Number.isNaN(serverMs)) return null;
    const halfRtt = Math.round((t1 - t0) / 2);
    return serverMs + halfRtt - t1;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Syncs authoritative UTC clock offset (`serverMs - Date.now()`).
 * Primary: same-origin HTTP `Date` header on `assets/super-frozen-logo.png` (zero CORS, instant on GitHub Pages CDN).
 * Fallback: `timeapi.io` and `worldtimeapi.org` (also used on localhost where local server Date == local clock).
 */
export async function syncServerTimeOffsetMs(): Promise<number> {
  const isLocalhost =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

  // Primary on production static hosts (GitHub Pages / Fastly CDN): same-origin HTTP Date header
  if (!isLocalhost) {
    const originOffset = await fetchSameOriginDateOffsetMs();
    if (originOffset !== null && Number.isFinite(originOffset)) {
      cachedServerTimeOffsetMs = originOffset;
      return cachedServerTimeOffsetMs;
    }
  }

  // Fallback (or localhost authoritative check): public UTC time APIs + same-origin header
  const results = await Promise.all([
    fetchJsonTimeOffsetMs('https://timeapi.io/api/time/current/zone?timeZone=UTC', (d) => {
      if (typeof d.dateTime === 'string') {
        const iso = d.dateTime.endsWith('Z') ? d.dateTime : `${d.dateTime}Z`;
        return Date.parse(iso);
      }
      return null;
    }),
    fetchJsonTimeOffsetMs('https://worldtimeapi.org/api/timezone/Etc/UTC', (d) => {
      if (typeof d.unixtime === 'number') return d.unixtime * 1000;
      if (typeof d.utc_datetime === 'string') return Date.parse(d.utc_datetime);
      return null;
    }),
    isLocalhost ? fetchSameOriginDateOffsetMs() : Promise.resolve(null),
  ]);

  const valid = results.filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
  if (valid.length > 0) {
    valid.sort((a, b) => a - b);
    cachedServerTimeOffsetMs = valid[Math.floor(valid.length / 2)];
  }
  return cachedServerTimeOffsetMs;
}

/**
 * Verifies the organizer preview PIN against its SHA-256 digest (zero plaintext PIN in bundle).
 */
export async function verifyAdminPin(pin: string): Promise<boolean> {
  const trimmed = pin.trim();
  if (!trimmed) return false;
  const digest = await computeSha256Hex(trimmed);
  return digest === ADMIN_PIN_SHA256;
}
