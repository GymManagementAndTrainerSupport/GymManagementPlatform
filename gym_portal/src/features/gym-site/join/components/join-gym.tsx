'use client';

import { createContext, useCallback, useContext, useMemo, useSyncExternalStore } from 'react';
import type { Locale } from '@/shared/i18n/config';
import type { GymSiteDictionary } from '../../lib/site-context';
import type { SiteImage, SiteTemplateId } from '../../types';
import { JoinDialog } from './join-dialog';
import { JoinFlow } from './join-flow';
import { PaymentView } from './payment-view';
import { joinThemes, type JoinTheme } from './theme';

export type JoinDictionary = GymSiteDictionary['join'];

export type JoinGym = {
  name: string;
  logo: SiteImage | null;
  locale: Locale;
  /** The gym's contact page, for visitors who can't join online. */
  contactHref: string;
};

/** Everything the modal's parts share. */
export type JoinShared = { t: JoinDictionary; theme: JoinTheme; gym: JoinGym };

type JoinContextValue = {
  href: (planId?: string) => string;
  open: (planId?: string) => void;
  restart: () => void;
  close: () => void;
};

const JoinContext = createContext<JoinContextValue | null>(null);
export const useJoinGym = () => useContext(JoinContext);

// The modal's state lives in the address: `?join=1[&plan=ID]` while choosing and filling in,
// `?join=payment&ref=…` when Chapa sends the visitor back. Links work without the modal open, a
// reload keeps it open, and Back closes it.
type View =
  | { kind: 'closed' }
  | { kind: 'join'; planId: string | null }
  | { kind: 'payment'; reference: string };

const URL_CHANGED = 'join-gym:url';
const PARAMS = ['join', 'plan', 'ref'];

function subscribe(onChange: () => void) {
  window.addEventListener('popstate', onChange);
  window.addEventListener(URL_CHANGED, onChange);
  return () => {
    window.removeEventListener('popstate', onChange);
    window.removeEventListener(URL_CHANGED, onChange);
  };
}

function viewOf(search: string): View {
  const params = new URLSearchParams(search);
  const join = params.get('join');
  if (join === '1') return { kind: 'join', planId: params.get('plan') };
  const reference = params.get('ref');
  if (join === 'payment' && reference) return { kind: 'payment', reference };
  return { kind: 'closed' };
}

/** Changes the address without a navigation (Next keeps its router state in sync). */
function setParams(update: (params: URLSearchParams) => void, mode: 'push' | 'replace') {
  const url = new URL(window.location.href);
  update(url.searchParams);
  if (mode === 'push') window.history.pushState({ joinGym: true }, '', url);
  else window.history.replaceState({}, '', url);
  window.dispatchEvent(new Event(URL_CHANGED));
}

/**
 * Joining the gym from any page of its website. Every "Join" call to action is a
 * `JoinGymButton`; they all open this one modal. While it is open the page behind is left out of
 * printing, so printing shows the member card only.
 */
export function JoinGymProvider({
  template,
  previewTemplate,
  gym,
  t,
  children,
}: {
  template: SiteTemplateId;
  /** The template being previewed (`?template=`), kept in join links; null on the live site. */
  previewTemplate: SiteTemplateId | null;
  gym: JoinGym;
  t: JoinDictionary;
  children: React.ReactNode;
}) {
  const search = useSyncExternalStore(
    subscribe,
    () => window.location.search,
    () => ''
  );
  const view = useMemo(() => viewOf(search), [search]);

  const open = useCallback((planId?: string) => {
    setParams((params) => {
      params.set('join', '1');
      params.delete('ref');
      if (planId) params.set('plan', planId);
      else params.delete('plan');
    }, 'push');
  }, []);

  const restart = useCallback(() => {
    setParams((params) => {
      params.set('join', '1');
      params.delete('ref');
      params.delete('plan');
    }, 'replace');
  }, []);

  const close = useCallback(() => {
    // Opened from this page: go back to the entry before it. Arrived with the modal open (a
    // reload, a shared link, the return from Chapa): remove the modal from the address.
    if ((window.history.state as { joinGym?: boolean } | null)?.joinGym) window.history.back();
    else setParams((params) => PARAMS.forEach((name) => params.delete(name)), 'replace');
  }, []);

  const context = useMemo<JoinContextValue>(
    () => ({
      href: (planId) =>
        `?${previewTemplate ? `template=${previewTemplate}&` : ''}join=1${planId ? `&plan=${encodeURIComponent(planId)}` : ''}`,
      open,
      restart,
      close,
    }),
    [previewTemplate, open, restart, close]
  );

  const shared = useMemo<JoinShared>(
    () => ({ t, theme: joinThemes[template], gym }),
    [t, template, gym]
  );

  return (
    <JoinContext.Provider value={context}>
      <div className={view.kind === 'closed' ? 'contents' : 'contents print:hidden'}>
        {children}
      </div>
      {view.kind !== 'closed' && (
        <JoinDialog shared={shared} onClose={close}>
          {view.kind === 'join' ? (
            <JoinFlow key="join" shared={shared} initialPlanId={view.planId} />
          ) : (
            <PaymentView
              key={view.reference}
              shared={shared}
              reference={view.reference}
              onRestart={restart}
              onDone={close}
            />
          )}
        </JoinDialog>
      )}
    </JoinContext.Provider>
  );
}

/**
 * A "Join" call to action. A real link (`?join=1`), so it also works in a new tab; a plain click
 * opens the modal in place. `planId` starts the modal with that plan chosen.
 */
export function JoinGymButton({
  planId,
  className,
  children,
}: {
  planId?: string;
  className?: string;
  children: React.ReactNode;
}) {
  const join = useJoinGym();
  return (
    <a
      href={join ? join.href(planId) : '?join=1'}
      aria-haspopup="dialog"
      className={className}
      onClick={(event) => {
        if (!join || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
        if (event.altKey || event.defaultPrevented) return;
        event.preventDefault();
        join.open(planId);
      }}
    >
      {children}
    </a>
  );
}
