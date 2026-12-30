// Offline-capable Service Worker for Gym Platform PWA.
// Caches static build assets, images, visited HTML pages, Next.js RSC/Flight
// navigation payloads, and read-only API GET responses so users can browse
// previously visited pages and cached data offline.
// Private caches (pages, RSC, API data) are cleared automatically on sign-out
// or session expiration via CLEAR_PRIVATE_CACHES / end-session requests.

const CACHE_VERSION = 'v3';
const STATIC_CACHE = `gym-platform-static-${CACHE_VERSION}`;
const IMAGE_CACHE = `gym-platform-images-${CACHE_VERSION}`;
const PAGE_CACHE = `gym-platform-pages-${CACHE_VERSION}`;
const RSC_CACHE = `gym-platform-rsc-${CACHE_VERSION}`;
const DATA_CACHE = `gym-platform-data-${CACHE_VERSION}`;

const ALL_CACHES = [STATIC_CACHE, IMAGE_CACHE, PAGE_CACHE, RSC_CACHE, DATA_CACHE];
const PRIVATE_CACHES = [PAGE_CACHE, RSC_CACHE, DATA_CACHE];

const OFFLINE_URL = '/offline.html';
const LAST_PAGE_KEY = '/__pwa_last_page__';

const PRECACHE_ASSETS = [
  OFFLINE_URL,
  '/pwa/icon.svg',
  '/pwa/icon-192.png',
  '/pwa/icon-512.png',
  '/pwa/apple-touch-icon.png',
  '/manifest.webmanifest',
];

const MAX_CACHE_ENTRIES = {
  [IMAGE_CACHE]: 80,
  [PAGE_CACHE]: 40,
  [RSC_CACHE]: 60,
  [DATA_CACHE]: 60,
};

const AUTH_REASON_VALUES = new Set(['signedOut', 'expired', 'deactivated']);

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) =>
        Promise.allSettled(
          PRECACHE_ASSETS.map(async (assetUrl) => {
            const response = await fetch(assetUrl);
            if (response.ok) {
              await cache.put(assetUrl, response);
            }
          })
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => !ALL_CACHES.includes(key)).map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

function isHttpUrl(url) {
  return url.protocol === 'http:' || url.protocol === 'https:';
}

function isSameOrigin(url) {
  return url.origin === self.location.origin;
}

function isDevAsset(url) {
  return (
    url.pathname.startsWith('/_next/webpack-hmr') ||
    url.pathname.includes('hot-update') ||
    url.pathname.endsWith('/eventsource')
  );
}

function isEndSessionPath(url) {
  return url.pathname.endsWith('/end-session');
}

function isAuthApiPath(url) {
  return url.pathname.startsWith('/api/auth/');
}

function isAuthRedirectPage(url) {
  if (!url.pathname.endsWith('/login')) return false;
  const reason = url.searchParams.get('reason');
  return reason !== null && AUTH_REASON_VALUES.has(reason);
}

function canonicalUrlWithoutRsc(url) {
  const clean = new URL(url.href);
  clean.searchParams.delete('_rsc');
  clean.hash = '';
  return clean.href;
}

function isRscRequest(request, url) {
  return request.headers.get('RSC') === '1' || url.searchParams.has('_rsc');
}

function isRscPrefetch(request) {
  return (
    request.headers.get('Next-Router-Prefetch') === '1' ||
    request.headers.has('Next-Router-Segment-Prefetch')
  );
}

function isImmutableStaticAsset(url) {
  return isSameOrigin(url) && url.pathname.startsWith('/_next/static/');
}

function isStaticShellAsset(request, url) {
  if (!isSameOrigin(url)) return false;
  return (
    url.pathname.startsWith('/pwa/') ||
    url.pathname === OFFLINE_URL ||
    url.pathname === '/manifest.webmanifest' ||
    url.pathname === '/favicon.ico' ||
    request.destination === 'font'
  );
}

function isImageAsset(request, url) {
  if (
    isSameOrigin(url) &&
    (url.pathname.startsWith('/_next/image') || url.pathname.startsWith('/images/'))
  ) {
    return true;
  }
  return request.destination === 'image';
}

function isCacheableApiGet(url) {
  return isSameOrigin(url) && url.pathname.startsWith('/api/') && !isAuthApiPath(url);
}

function isWarmableAssetUrl(url) {
  if (!isSameOrigin(url) || !isHttpUrl(url) || isDevAsset(url)) return false;
  return (
    url.pathname.startsWith('/_next/static/') ||
    url.pathname.startsWith('/_next/image') ||
    url.pathname.startsWith('/images/') ||
    url.pathname.startsWith('/pwa/') ||
    url.pathname === '/manifest.webmanifest'
  );
}

async function clearPrivateCaches() {
  await Promise.all(PRIVATE_CACHES.map((cacheName) => caches.delete(cacheName)));
}

async function trimCache(cacheName) {
  const maxEntries = MAX_CACHE_ENTRIES[cacheName];
  if (!maxEntries) return;

  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  const evictable = keys.filter((req) => new URL(req.url).pathname !== LAST_PAGE_KEY);
  const excess = evictable.length - maxEntries;
  if (excess <= 0) return;

  await Promise.all(evictable.slice(0, excess).map((req) => cache.delete(req)));
}

async function putInCache(cacheName, key, response) {
  const cache = await caches.open(cacheName);
  await cache.put(key, response);
  await trimCache(cacheName);
}

function canCacheHtml(response, url) {
  if (!response || !response.ok || response.redirected) return false;
  if (isEndSessionPath(url) || isAuthRedirectPage(url)) return false;
  const contentType = response.headers.get('content-type') || '';
  return contentType.includes('text/html');
}

function isEntryRoute(url) {
  return url.pathname === '/' || url.pathname === '/en' || url.pathname === '/am';
}

async function handleNavigationRequest(request, url) {
  if (isEndSessionPath(url)) {
    await clearPrivateCaches();
    return fetch(request);
  }

  const cacheKey = canonicalUrlWithoutRsc(url);

  try {
    const response = await fetch(request);
    if (canCacheHtml(response, url)) {
      const pageCopy = response.clone();
      const cache = await caches.open(PAGE_CACHE);
      await cache.put(cacheKey, pageCopy);
      // Remember the latest non-login page so launching the PWA at '/' offline works.
      if (!url.pathname.endsWith('/login')) {
        await cache.put(LAST_PAGE_KEY, response.clone());
      }
      await trimCache(PAGE_CACHE);
    }
    return response;
  } catch {
    const pageCache = await caches.open(PAGE_CACHE);
    const exactMatch = await pageCache.match(cacheKey, { ignoreVary: true });
    if (exactMatch) return exactMatch;

    if (isEntryRoute(url)) {
      const lastPage = await pageCache.match(LAST_PAGE_KEY, { ignoreVary: true });
      if (lastPage) return lastPage;
    }

    const offlinePage = await caches.match(OFFLINE_URL, { ignoreVary: true });
    return (
      offlinePage ||
      new Response('You are offline. Please reconnect and try again.', {
        status: 503,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      })
    );
  }
}

async function handleRscRequest(request, url) {
  // Never overwrite a full RSC payload with a partial Next.js prefetch fragment.
  if (isRscPrefetch(request)) return fetch(request);

  const cacheKey = canonicalUrlWithoutRsc(url);

  try {
    const response = await fetch(request);
    const contentType = response.headers.get('content-type') || '';
    if (response.ok && !response.redirected && contentType.includes('text/x-component')) {
      await putInCache(RSC_CACHE, cacheKey, response.clone());
    }
    return response;
  } catch {
    const rscCache = await caches.open(RSC_CACHE);
    const cached = await rscCache.match(cacheKey, { ignoreVary: true });
    if (cached) return cached;

    return new Response('', { status: 503, statusText: 'Offline' });
  }
}

async function handleApiGetRequest(request) {
  try {
    const response = await fetch(request);
    if (response.ok && !response.redirected && response.type === 'basic') {
      await putInCache(DATA_CACHE, request.url, response.clone());
    }
    return response;
  } catch {
    const dataCache = await caches.open(DATA_CACHE);
    const cached = await dataCache.match(request.url, { ignoreVary: true });
    if (cached) return cached;

    return new Response(
      JSON.stringify({
        error: 'offline',
        message: 'You are offline and no cached data is available.',
      }),
      {
        status: 503,
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
      }
    );
  }
}

async function handleCacheFirst(request, cacheName, revalidate) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);

  if (cached && !revalidate) {
    return cached;
  }

  const networkFetch = fetch(request)
    .then(async (response) => {
      if (response && (response.ok || response.type === 'opaque')) {
        await putInCache(cacheName, request, response.clone());
      }
      return response;
    })
    .catch(() => cached);

  return cached || networkFetch;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (!isHttpUrl(url) || isDevAsset(url)) return;

  if (request.mode === 'navigate') {
    event.respondWith(handleNavigationRequest(request, url));
    return;
  }

  if (isSameOrigin(url) && isRscRequest(request, url)) {
    event.respondWith(handleRscRequest(request, url));
    return;
  }

  if (isCacheableApiGet(url)) {
    event.respondWith(handleApiGetRequest(request));
    return;
  }

  if (isImmutableStaticAsset(url)) {
    event.respondWith(handleCacheFirst(request, STATIC_CACHE, false));
    return;
  }

  if (isStaticShellAsset(request, url)) {
    event.respondWith(handleCacheFirst(request, STATIC_CACHE, true));
    return;
  }

  if (isImageAsset(request, url)) {
    event.respondWith(handleCacheFirst(request, IMAGE_CACHE, true));
  }
});

async function warmPageAndAssets(pageUrl, assetUrls) {
  const tasks = [];

  if (typeof pageUrl === 'string') {
    try {
      const parsed = new URL(pageUrl);
      if (
        isSameOrigin(parsed) &&
        isHttpUrl(parsed) &&
        !isEndSessionPath(parsed) &&
        !isAuthRedirectPage(parsed) &&
        !parsed.pathname.startsWith('/api/')
      ) {
        const cacheKey = canonicalUrlWithoutRsc(parsed);
        tasks.push(
          fetch(parsed.href, { credentials: 'same-origin' })
            .then(async (response) => {
              if (!canCacheHtml(response, parsed)) return;
              const pageCache = await caches.open(PAGE_CACHE);
              await pageCache.put(cacheKey, response.clone());
              if (!parsed.pathname.endsWith('/login')) {
                await pageCache.put(LAST_PAGE_KEY, response.clone());
              }
              await trimCache(PAGE_CACHE);
            })
            .catch(() => {})
        );
      }
    } catch {
      // Ignore malformed URLs.
    }
  }

  if (Array.isArray(assetUrls)) {
    const uniqueAssets = [...new Set(assetUrls)].slice(0, 80);
    for (const rawUrl of uniqueAssets) {
      if (typeof rawUrl !== 'string') continue;
      try {
        const parsed = new URL(rawUrl, self.location.origin);
        if (!isWarmableAssetUrl(parsed)) continue;
        const targetCacheName =
          parsed.pathname.startsWith('/_next/image') || parsed.pathname.startsWith('/images/')
            ? IMAGE_CACHE
            : STATIC_CACHE;
        tasks.push(
          caches.open(targetCacheName).then(async (cache) => {
            const existing = await cache.match(parsed.href);
            if (existing) return;
            const response = await fetch(parsed.href);
            if (response.ok) {
              await putInCache(targetCacheName, parsed.href, response);
            }
          })
        );
      } catch {
        // Ignore individual asset warm failures.
      }
    }
  }

  await Promise.allSettled(tasks);
}

self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || typeof data !== 'object') return;

  if (data.type === 'CLEAR_PRIVATE_CACHES') {
    event.waitUntil(clearPrivateCaches());
    return;
  }

  if (data.type === 'CACHE_URLS') {
    event.waitUntil(warmPageAndAssets(data.pageUrl, data.assetUrls));
    return;
  }

  if (data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
