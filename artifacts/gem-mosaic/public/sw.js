/* GEM Mosaic Offline Service Worker
 * Caches the app shell, 2D/3D site plan & monument imagery, Vite bundles,
 * and active journey API responses so full page reloads work cleanly inside
 * museum halls without cellular or Wi-Fi signal.
 */

const CACHE_VERSION = 'v1';
const APP_SHELL_CACHE = `gem-mosaic-shell-${CACHE_VERSION}`;
const ASSET_CACHE = `gem-mosaic-assets-${CACHE_VERSION}`;
const API_CACHE = `gem-mosaic-api-${CACHE_VERSION}`;
const ACTIVE_CACHES = new Set([APP_SHELL_CACHE, ASSET_CACHE, API_CACHE]);

const CORE_SHELL_URLS = ['./', './index.html', './favicon.svg'];
const CORE_ASSET_URLS = ['./images/gem-site-plan.png'];

function resolveFromScope(relativePath) {
  return new URL(relativePath, self.registration.scope).toString();
}

function isImagePath(pathname) {
  return (
    pathname.includes('/images/') ||
    /\.(?:png|jpe?g|webp|gif|svg|ico|avif)$/i.test(pathname)
  );
}

function isFontOrStaticAsset(url) {
  return (
    url.origin === 'https://fonts.googleapis.com' ||
    url.origin === 'https://fonts.gstatic.com' ||
    /\.(?:woff2?|ttf|otf)$/i.test(url.pathname)
  );
}

function isImmutableViteBundle(pathname) {
  return pathname.includes('/assets/') && /\.(?:js|css|mjs)$/i.test(pathname);
}

function isCacheableApiPath(pathname) {
  if (!pathname.startsWith('/api/')) return false;
  // Never cache healthz so the UI accurately reflects offline status.
  if (pathname === '/api/healthz') return false;
  return true;
}

async function safeCacheAdd(cache, url) {
  try {
    const req = new Request(url, { cache: 'reload' });
    const res = await fetch(req);
    if (res && res.ok) {
      await cache.put(url, res);
    }
  } catch {
    // Ignore individual pre-cache failures (e.g. optional file in dev mode)
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const [shellCache, assetCache] = await Promise.all([
        caches.open(APP_SHELL_CACHE),
        caches.open(ASSET_CACHE),
      ]);
      await Promise.allSettled([
        ...CORE_SHELL_URLS.map((p) => safeCacheAdd(shellCache, resolveFromScope(p))),
        ...CORE_ASSET_URLS.map((p) => safeCacheAdd(assetCache, resolveFromScope(p))),
      ]);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((k) => k.startsWith('gem-mosaic-') && !ACTIVE_CACHES.has(k))
          .map((k) => caches.delete(k)),
      );
      await self.clients.claim();
    })(),
  );
});

async function cacheUrls(urls) {
  if (!Array.isArray(urls) || urls.length === 0) return;
  const [shellCache, assetCache, apiCache] = await Promise.all([
    caches.open(APP_SHELL_CACHE),
    caches.open(ASSET_CACHE),
    caches.open(API_CACHE),
  ]);

  await Promise.allSettled(
    urls.map(async (rawUrl) => {
      if (typeof rawUrl !== 'string' || !rawUrl) return;
      const url = new URL(rawUrl, self.registration.scope);
      if (url.origin !== self.location.origin) return;

      const targetCache = isCacheableApiPath(url.pathname)
        ? apiCache
        : isImagePath(url.pathname)
          ? assetCache
          : shellCache;

      const existing = await targetCache.match(url.toString());
      if (existing && !isCacheableApiPath(url.pathname)) return;

      const res = await fetch(url.toString());
      if (res && res.ok) {
        await targetCache.put(url.toString(), res.clone());
      }
    }),
  );
}

async function putJourneyJson(rawUrl, data) {
  if (typeof rawUrl !== 'string' || !rawUrl || data == null) return;
  const url = new URL(rawUrl, self.registration.scope);
  if (url.origin !== self.location.origin) return;
  const apiCache = await caches.open(API_CACHE);
  const response = new Response(JSON.stringify(data), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'X-Gem-Offline-Cache': '1',
    },
  });
  await apiCache.put(url.toString(), response);
}

self.addEventListener('message', (event) => {
  const msg = event.data;
  if (!msg || typeof msg !== 'object') return;

  if (msg.type === 'SKIP_WAITING') {
    self.skipWaiting();
    return;
  }

  if (msg.type === 'CACHE_JOURNEY_ASSETS') {
    event.waitUntil(cacheUrls(msg.urls));
    return;
  }

  if (msg.type === 'PUT_JOURNEY_CACHE') {
    event.waitUntil(putJourneyJson(msg.url, msg.data));
  }
});

async function handleNavigation(request) {
  const shellCache = await caches.open(APP_SHELL_CACHE);
  try {
    const response = await fetch(request);
    if (response && response.ok) {
      const clone = response.clone();
      await Promise.allSettled([
        shellCache.put(request, clone),
        shellCache.put(resolveFromScope('./'), response.clone()),
      ]);
    }
    return response;
  } catch {
    const direct = await shellCache.match(request);
    if (direct) return direct;
    const withoutQuery = await shellCache.match(request, { ignoreSearch: true });
    if (withoutQuery) return withoutQuery;
    const rootShell = await shellCache.match(resolveFromScope('./'));
    if (rootShell) return rootShell;
    const indexShell = await shellCache.match(resolveFromScope('./index.html'));
    if (indexShell) return indexShell;
    return new Response(
      '<!doctype html><html><head><meta charset="utf-8"><title>GEM Mosaic Offline</title></head><body><h1>GEM Mosaic is offline</h1><p>Please reconnect briefly to load this journey.</p></body></html>',
      { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } },
    );
  }
}

async function handleApiGet(request) {
  const apiCache = await caches.open(API_CACHE);
  try {
    const response = await fetch(request);
    if (response && response.ok) {
      await apiCache.put(request, response.clone());
    }
    return response;
  } catch {
    const cached = await apiCache.match(request);
    if (cached) return cached;
    return new Response(JSON.stringify({ error: 'Offline and no cached data available' }), {
      status: 503,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    });
  }
}

async function handleCacheFirst(request, cacheName, revalidateInBackground) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) {
    if (revalidateInBackground) {
      fetch(request)
        .then((res) => {
          if (res && res.ok) cache.put(request, res.clone());
        })
        .catch(() => {});
    }
    return cached;
  }
  const response = await fetch(request);
  if (response && response.ok) {
    await cache.put(request, response.clone());
  }
  return response;
}

async function handleNetworkFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  try {
    const response = await fetch(request);
    if (response && response.ok) {
      await cache.put(request, response.clone());
    }
    return response;
  } catch {
    const cached = await cache.match(request);
    if (cached) return cached;
    throw new Error('Offline and resource not cached');
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  // Cross-origin Google Fonts
  if (url.origin !== self.location.origin) {
    if (isFontOrStaticAsset(url)) {
      event.respondWith(handleCacheFirst(request, ASSET_CACHE, true));
    }
    return;
  }

  // SPA navigation (e.g. reloading /journey/:id offline)
  if (request.mode === 'navigate') {
    event.respondWith(handleNavigation(request));
    return;
  }

  // Active journey & museum stop API responses
  if (url.pathname.startsWith('/api/')) {
    if (isCacheableApiPath(url.pathname)) {
      event.respondWith(handleApiGet(request));
    }
    return;
  }

  // Site plan & monument imagery (2D/3D map textures + stop photos)
  if (isImagePath(url.pathname) || isFontOrStaticAsset(url)) {
    event.respondWith(handleCacheFirst(request, ASSET_CACHE, true));
    return;
  }

  // Hashed Vite production bundles
  if (isImmutableViteBundle(url.pathname)) {
    event.respondWith(handleCacheFirst(request, APP_SHELL_CACHE, false));
    return;
  }

  // App shell JS/CSS/Vite dev modules: network-first so dev HMR stays live,
  // with full offline cache fallback on reload.
  event.respondWith(handleNetworkFirst(request, APP_SHELL_CACHE));
});
