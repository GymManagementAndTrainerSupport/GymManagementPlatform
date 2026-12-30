import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { describe, expect, it, vi } from 'vitest';

const SW_PATH = path.resolve(process.cwd(), 'public/sw.js');
const ORIGIN = 'https://app.gymplatform.test';

function createMockCacheStorage() {
  const stores = new Map<string, Map<string, Response>>();

  const getStore = (name: string) => {
    let store = stores.get(name);
    if (!store) {
      store = new Map<string, Response>();
      stores.set(name, store);
    }
    return store;
  };

  const normalizeKey = (req: Request | string) => {
    const raw = typeof req === 'string' ? req : req.url;
    return new URL(raw, ORIGIN).href;
  };

  const open = async (name: string) => {
    const store = getStore(name);
    return {
      match: async (req: Request | string) => {
        const hit = store.get(normalizeKey(req));
        return hit ? hit.clone() : undefined;
      },
      put: async (req: Request | string, response: Response) => {
        store.set(normalizeKey(req), response.clone());
      },
      delete: async (req: Request | string) => store.delete(normalizeKey(req)),
      keys: async () => [...store.keys()].map((url) => new Request(url)),
    };
  };

  const api = {
    open,
    keys: async () => [...stores.keys()],
    delete: async (name: string) => stores.delete(name),
    match: async (req: Request | string) => {
      const key = normalizeKey(req);
      for (const store of stores.values()) {
        const hit = store.get(key);
        if (hit) return hit.clone();
      }
      return undefined;
    },
    stores,
  };

  return api;
}

function loadServiceWorker(
  fetchImpl: (input: Request | string, init?: RequestInit) => Promise<Response>
) {
  const listeners = new Map<string, Array<(event: unknown) => void>>();
  const caches = createMockCacheStorage();
  const skipWaiting = vi.fn(async () => {});
  const claim = vi.fn(async () => {});

  const selfObj = {
    location: new URL(ORIGIN),
    skipWaiting,
    clients: { claim },
    addEventListener: (type: string, handler: (event: unknown) => void) => {
      const list = listeners.get(type) ?? [];
      list.push(handler);
      listeners.set(type, list);
    },
  };

  const context = vm.createContext({
    self: selfObj,
    caches,
    fetch: vi.fn(fetchImpl),
    URL,
    Request,
    Response,
    Headers,
    Set,
    Map,
    Promise,
    JSON,
    console,
  });

  const code = fs.readFileSync(SW_PATH, 'utf8');
  vm.runInContext(code, context, { filename: 'sw.js' });

  const dispatchExtendable = async (type: string, extra: Record<string, unknown> = {}) => {
    const promises: Promise<unknown>[] = [];
    const handlers = listeners.get(type) ?? [];
    for (const handler of handlers) {
      handler({
        ...extra,
        waitUntil: (p: Promise<unknown>) => promises.push(p),
      });
    }
    await Promise.all(promises);
  };

  const dispatchFetch = async (request: Request): Promise<Response | undefined> => {
    let respondedWith: Promise<Response> | undefined;
    const handlers = listeners.get('fetch') ?? [];
    for (const handler of handlers) {
      handler({
        request,
        respondWith: (p: Promise<Response>) => {
          respondedWith = p;
        },
        waitUntil: () => {},
      });
    }
    return respondedWith ? await respondedWith : undefined;
  };

  return {
    caches,
    skipWaiting,
    claim,
    dispatchExtendable,
    dispatchFetch,
    fetchMock: context.fetch,
  };
}

function makeNavRequest(url: string) {
  const req = new Request(url, { method: 'GET' });
  Object.defineProperty(req, 'mode', { value: 'navigate' });
  return req;
}

describe('public/sw.js offline caching', () => {
  it('precaches core assets on install and cleans legacy v1 caches on activate', async () => {
    const sw = loadServiceWorker(async () => new Response('ok', { status: 200 }));
    await sw.caches.open('gym-platform-static-v1');

    await sw.dispatchExtendable('install');
    expect(sw.skipWaiting).toHaveBeenCalledTimes(1);
    expect(sw.caches.stores.get('gym-platform-static-v3')?.has(`${ORIGIN}/offline.html`)).toBe(
      true
    );
    expect(
      sw.caches.stores.get('gym-platform-static-v3')?.has(`${ORIGIN}/manifest.webmanifest`)
    ).toBe(true);

    await sw.dispatchExtendable('activate');
    expect(sw.claim).toHaveBeenCalledTimes(1);
    expect(sw.caches.stores.has('gym-platform-static-v1')).toBe(false);
    expect(sw.caches.stores.has('gym-platform-static-v3')).toBe(true);
  });

  it('caches visited HTML pages and serves them (and entry route /) offline', async () => {
    let online = true;
    const sw = loadServiceWorker(async (input) => {
      if (!online) throw new TypeError('Failed to fetch');
      const url = typeof input === 'string' ? input : input.url;
      return new Response(`<html><body>Page: ${url}</body></html>`, {
        status: 200,
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      });
    });

    const dashUrl = `${ORIGIN}/en/member/dashboard`;
    const first = await sw.dispatchFetch(makeNavRequest(dashUrl));
    expect(first?.status).toBe(200);
    expect(await first?.text()).toContain(dashUrl);

    online = false;
    const offlineDash = await sw.dispatchFetch(makeNavRequest(dashUrl));
    expect(offlineDash?.status).toBe(200);
    expect(await offlineDash?.text()).toContain(dashUrl);

    const offlineHome = await sw.dispatchFetch(makeNavRequest(`${ORIGIN}/`));
    expect(offlineHome?.status).toBe(200);
    expect(await offlineHome?.text()).toContain(dashUrl);
  });

  it('does not cache redirected auth responses', async () => {
    const sw = loadServiceWorker(async () => {
      const response = new Response('<html>login</html>', {
        status: 200,
        headers: { 'Content-Type': 'text/html' },
      });
      Object.defineProperty(response, 'redirected', { value: true });
      return response;
    });

    await sw.dispatchFetch(makeNavRequest(`${ORIGIN}/en/member/training`));
    expect(sw.caches.stores.get('gym-platform-pages-v3')?.size ?? 0).toBe(0);
  });

  it('caches full RSC payloads ignoring _rsc hash and skips partial prefetches', async () => {
    let online = true;
    const sw = loadServiceWorker(async () => {
      if (!online) throw new TypeError('Failed to fetch');
      return new Response('0:["$","div",null,{"children":"cached rsc"}]', {
        status: 200,
        headers: { 'Content-Type': 'text/x-component' },
      });
    });

    // Partial prefetch must NOT populate RSC cache.
    const prefetchReq = new Request(`${ORIGIN}/en/member/training?_rsc=pre1`, {
      headers: { RSC: '1', 'Next-Router-Prefetch': '1' },
    });
    await sw.dispatchFetch(prefetchReq);
    expect(sw.caches.stores.get('gym-platform-rsc-v3')?.size ?? 0).toBe(0);

    // Full RSC navigation populates RSC cache.
    const fullReq = new Request(`${ORIGIN}/en/member/training?_rsc=hash1`, {
      headers: { RSC: '1' },
    });
    await sw.dispatchFetch(fullReq);
    expect(sw.caches.stores.get('gym-platform-rsc-v3')?.size).toBe(1);

    // Offline client navigation with a different _rsc hash still hits the cached payload.
    online = false;
    const offlineRscReq = new Request(`${ORIGIN}/en/member/training?_rsc=hash2`, {
      headers: { RSC: '1' },
    });
    const offlineRes = await sw.dispatchFetch(offlineRscReq);
    expect(offlineRes?.status).toBe(200);
    expect(await offlineRes?.text()).toContain('cached rsc');
  });

  it('caches non-auth API GET responses and leaves /api/auth/ uncached', async () => {
    let online = true;
    const sw = loadServiceWorker(async (input) => {
      if (!online) throw new TypeError('Failed to fetch');
      const url = typeof input === 'string' ? input : input.url;
      const response = new Response(JSON.stringify({ url }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
      Object.defineProperty(response, 'type', { value: 'basic' });
      return response;
    });

    // /api/auth/ is never intercepted for caching.
    const authRes = await sw.dispatchFetch(new Request(`${ORIGIN}/api/auth/session`));
    expect(authRes).toBeUndefined();

    // Non-auth API GET is cached and served offline.
    const apiUrl = `${ORIGIN}/api/member/workouts`;
    await sw.dispatchFetch(new Request(apiUrl));
    online = false;
    const offlineApi = await sw.dispatchFetch(new Request(apiUrl));
    expect(offlineApi?.status).toBe(200);
    expect(await offlineApi?.json()).toEqual({ url: apiUrl });
  });

  it('warms initial page and static assets via CACHE_URLS and clears private caches on CLEAR_PRIVATE_CACHES', async () => {
    const sw = loadServiceWorker(async (input) => {
      const url = typeof input === 'string' ? input : input.url;
      if (url.includes('/_next/static/')) {
        return new Response('console.log("chunk")', {
          status: 200,
          headers: { 'Content-Type': 'application/javascript' },
        });
      }
      return new Response('<html><body>warmed</body></html>', {
        status: 200,
        headers: { 'Content-Type': 'text/html' },
      });
    });

    await sw.dispatchExtendable('message', {
      data: {
        type: 'CACHE_URLS',
        pageUrl: `${ORIGIN}/en/desk/dashboard`,
        assetUrls: [`${ORIGIN}/_next/static/chunks/app.js`],
      },
    });

    expect(sw.caches.stores.get('gym-platform-pages-v3')?.has(`${ORIGIN}/en/desk/dashboard`)).toBe(
      true
    );
    expect(
      sw.caches.stores.get('gym-platform-static-v3')?.has(`${ORIGIN}/_next/static/chunks/app.js`)
    ).toBe(true);

    await sw.caches.open('gym-platform-rsc-v3');
    await sw.caches.open('gym-platform-data-v3');
    await sw.dispatchExtendable('message', { data: { type: 'CLEAR_PRIVATE_CACHES' } });

    expect(sw.caches.stores.has('gym-platform-pages-v3')).toBe(false);
    expect(sw.caches.stores.has('gym-platform-rsc-v3')).toBe(false);
    expect(sw.caches.stores.has('gym-platform-data-v3')).toBe(false);
    expect(
      sw.caches.stores.get('gym-platform-static-v3')?.has(`${ORIGIN}/_next/static/chunks/app.js`)
    ).toBe(true);
  });
});
