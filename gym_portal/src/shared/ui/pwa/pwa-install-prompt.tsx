'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { CloseIcon } from '@/shared/ui/icons';

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
};

const DISMISS_KEY = 'gp_pwa_install_dismissed_v1';
const AUTH_CLEAR_REASONS = new Set(['signedOut', 'expired', 'deactivated']);
const WARMABLE_PREFIXES = [
  '/_next/static/',
  '/_next/image',
  '/images/',
  '/pwa/',
  '/manifest.webmanifest',
];

function subscribeOnline(callback: () => void) {
  window.addEventListener('online', callback);
  window.addEventListener('offline', callback);
  return () => {
    window.removeEventListener('online', callback);
    window.removeEventListener('offline', callback);
  };
}

function getIsOfflineSnapshot() {
  return !navigator.onLine;
}

function getIsOfflineServerSnapshot() {
  return false;
}

function isAuthClearUrl(location: Location) {
  if (!location.pathname.endsWith('/login')) return false;
  const reason = new URLSearchParams(location.search).get('reason');
  return reason !== null && AUTH_CLEAR_REASONS.has(reason);
}

function collectWarmableAssets(): string[] {
  if (typeof performance === 'undefined' || !performance.getEntriesByType) return [];
  const entries = performance.getEntriesByType('resource');
  const origin = window.location.origin;
  const urls: string[] = [];

  for (const entry of entries) {
    if (typeof entry.name !== 'string') continue;
    try {
      const parsed = new URL(entry.name);
      if (parsed.origin !== origin) continue;
      if (WARMABLE_PREFIXES.some((prefix) => parsed.pathname.startsWith(prefix))) {
        urls.push(parsed.href);
      }
    } catch {
      // Ignore malformed resource entries.
    }
  }

  return urls;
}

function syncCurrentPageWithWorker(worker: ServiceWorker | null) {
  if (!worker) return;

  if (isAuthClearUrl(window.location)) {
    worker.postMessage({ type: 'CLEAR_PRIVATE_CACHES' });
    return;
  }

  if (!navigator.onLine) return;

  worker.postMessage({
    type: 'CACHE_URLS',
    pageUrl: window.location.href,
    assetUrls: collectWarmableAssets(),
  });
}

/**
 * Registers the service worker at scope '/', warms the current page and its static assets into
 * Cache Storage for immediate offline use, clears private caches after sign-out/expiry, shows
 * a minimal offline indicator when disconnected, and prompts installation when supported.
 */
export function PwaInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [visible, setVisible] = useState(false);
  const isOffline = useSyncExternalStore(
    subscribeOnline,
    getIsOfflineSnapshot,
    getIsOfflineServerSnapshot
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;

    let synced = false;
    const syncOnce = (worker: ServiceWorker | null) => {
      if (!worker || synced) return;
      synced = true;
      syncCurrentPageWithWorker(worker);
    };

    const handleControllerChange = () => {
      syncOnce(navigator.serviceWorker.controller);
    };

    if ('serviceWorker' in navigator) {
      if (process.env.NODE_ENV !== 'production') {
        // Never let cached dev chunks mask live code changes during `next dev`.
        navigator.serviceWorker
          .getRegistrations()
          .then((registrations) => Promise.all(registrations.map((reg) => reg.unregister())))
          .catch(() => {});
        if ('caches' in window) {
          window.caches
            .keys()
            .then((keys) =>
              Promise.all(
                keys
                  .filter((key) => key.startsWith('gym-platform-'))
                  .map((key) => window.caches.delete(key))
              )
            )
            .catch(() => {});
        }
      } else {
        navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange);
        navigator.serviceWorker
          .register('/sw.js', { scope: '/', updateViaCache: 'none' })
          .then((registration) => {
            if (registration.waiting) {
              registration.waiting.postMessage({ type: 'SKIP_WAITING' });
            }
            return navigator.serviceWorker.ready;
          })
          .then((registration) => {
            syncOnce(navigator.serviceWorker.controller ?? registration.active);
          })
          .catch(() => {
            // Ignore registration errors in unsupported/private browsing contexts.
          });
      }
    }

    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;

    let dismissed = false;
    try {
      dismissed = window.localStorage.getItem(DISMISS_KEY) === '1';
    } catch {
      dismissed = false;
    }

    const handleBeforeInstallPrompt = (event: Event) => {
      if (isStandalone) return;
      event.preventDefault();
      if (dismissed) return;
      setDeferredPrompt(event as BeforeInstallPromptEvent);
      setVisible(true);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setVisible(false);
    };

    if (!isStandalone) {
      window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.addEventListener('appinstalled', handleAppInstalled);
    }

    return () => {
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange);
      }
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  if (isOffline) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="fixed right-4 bottom-4 left-4 z-50 mx-auto flex max-w-xs items-center justify-center gap-2 border border-amber-400/35 bg-zinc-950/95 px-3.5 py-2 text-xs font-semibold text-amber-200 shadow-[0_12px_36px_rgba(0,0,0,0.75)] backdrop-blur-md sm:left-auto sm:mx-0"
      >
        <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-amber-400" />
        <span>Offline · Showing cached content</span>
      </div>
    );
  }

  if (!visible || !deferredPrompt) return null;

  const handleInstall = async () => {
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setVisible(false);
        setDeferredPrompt(null);
      }
    } catch {
      setVisible(false);
      setDeferredPrompt(null);
    }
  };

  const handleDismiss = () => {
    setVisible(false);
    setDeferredPrompt(null);
    try {
      window.localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <div
      role="region"
      aria-label="Install app"
      className="fixed right-4 bottom-4 left-4 z-50 mx-auto flex max-w-sm items-center justify-between gap-3 border border-white/15 bg-zinc-950/95 px-4 py-3 text-white shadow-[0_16px_48px_rgba(0,0,0,0.75)] backdrop-blur-md sm:left-auto sm:mx-0"
    >
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-white">Install Gym Platform</p>
        <p className="text-xs text-zinc-400">Quick access from your home screen.</p>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={handleInstall}
          className="bg-brand-400 hover:bg-brand-300 focus-visible:outline-brand-400 h-8 px-3 text-xs font-bold text-black focus-visible:outline-2"
        >
          Install
        </button>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss install prompt"
          className="focus-visible:outline-brand-400 grid size-8 place-items-center text-zinc-400 hover:bg-white/10 hover:text-white focus-visible:outline-2"
        >
          <CloseIcon className="size-4" />
        </button>
      </div>
    </div>
  );
}
