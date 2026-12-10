import type { Journey } from '@workspace/api-client-react';

/** Monument photos referenced by the 2D/3D indoor map */
export const MAP_ASSET_PATHS: readonly string[] = [
  'images/gem-site-plan.png',
  'images/stop-hanging-obelisk.png',
  'images/stop-grand-hall-ramses.png',
  'images/stop-grand-staircase.png',
  'images/stop-giza-window.png',
  'images/stop-royal-regalia.png',
  'images/stop-khufu-boat.png',
  'images/stop-daily-life.png',
  'images/stop-senet-mystery.png',
  'images/stop-fine-dining.png',
  'images/stop-hololens.png',
  'images/stop-children-museum.png',
  'images/stop-gardens.png',
  'images/stop-conservation-window.png',
];

function normalizeBaseUrl(baseUrl?: string): string {
  const raw = baseUrl ?? '/';
  return raw.endsWith('/') ? raw : `${raw}/`;
}

function resolveImageUrl(imageUrl: string | undefined, baseUrl: string): string | null {
  if (!imageUrl) return null;
  if (/^https?:\/\//i.test(imageUrl)) return imageUrl;
  const clean = imageUrl.replace(/^\/+/, '').replace(/^images\//, '');
  return `${baseUrl}images/${clean}`;
}

/**
 * Collects all same-origin URLs that should be cached for offline reload
 * of an active journey (site plan, 2D/3D monument textures, stop photos,
 * and journey/stops API endpoints).
 */
export function buildJourneyAssetUrls(journey: Journey, baseUrl = '/'): string[] {
  const base = normalizeBaseUrl(baseUrl);
  const urls = new Set<string>();

  urls.add(base);
  urls.add(`${base}journey/${encodeURIComponent(journey.id)}`);
  urls.add(`/api/journeys/${encodeURIComponent(journey.id)}`);
  urls.add('/api/stops');

  for (const rel of MAP_ASSET_PATHS) {
    urls.add(`${base}${rel}`);
  }

  for (const js of journey.stops) {
    const stopImg = resolveImageUrl(js.stop?.imageUrl, base);
    if (stopImg) urls.add(stopImg);
  }

  return Array.from(urls);
}

async function postMessageToServiceWorker(message: Record<string, unknown>): Promise<boolean> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return false;
  }

  try {
    if (navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage(message);
      return true;
    }
    const reg = await navigator.serviceWorker.ready;
    if (reg?.active) {
      reg.active.postMessage(message);
      return true;
    }
  } catch {
    // Ignore SW messaging failures in restricted environments
  }
  return false;
}

/**
 * Registers the lightweight GEM Mosaic offline service worker.
 * Safe to call in any environment; silently no-ops when unsupported.
 */
export async function registerOfflineServiceWorker(
  baseUrl = '/',
): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return null;
  if (!('serviceWorker' in navigator)) return null;

  const base = normalizeBaseUrl(baseUrl);
  try {
    const registration = await navigator.serviceWorker.register(`${base}sw.js`, {
      scope: base,
    });
    return registration;
  } catch (err) {
    console.warn('[offline-sw] Registration failed:', err);
    return null;
  }
}

/**
 * Syncs the latest journey JSON directly into the service worker API cache
 * so client-side updates (completed stops, Look Up stamps, replans) stay
 * consistent with localStorage across offline reloads.
 */
export function syncJourneyToOfflineCache(journey: Journey): Promise<boolean> {
  return postMessageToServiceWorker({
    type: 'PUT_JOURNEY_CACHE',
    url: `/api/journeys/${encodeURIComponent(journey.id)}`,
    data: journey,
  });
}

/**
 * Warms the service worker cache with the active journey JSON, site plan,
 * and 2D/3D map monument imagery so reloading offline renders seamlessly.
 */
export async function warmJourneyOfflineCache(
  journey: Journey,
  baseUrl = '/',
): Promise<boolean> {
  const urls = buildJourneyAssetUrls(journey, baseUrl);
  const [synced, warmed] = await Promise.all([
    syncJourneyToOfflineCache(journey),
    postMessageToServiceWorker({
      type: 'CACHE_JOURNEY_ASSETS',
      urls,
    }),
  ]);
  return synced || warmed;
}
