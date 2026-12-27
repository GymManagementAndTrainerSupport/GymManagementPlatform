'use client';

import Image from 'next/image';
import { useState } from 'react';
import type { Locale } from '@/shared/i18n/config';
import type { PortalConfig } from './portal-config-shared';
import { PortalHeader } from './portal-header';
import { PortalProfileModalProvider } from './portal-profile-modal-context';
import { PortalSidebar } from './portal-sidebar';

type PortalShellClientProps = {
  locale: Locale;
  config: PortalConfig;
  userSlot: React.ReactNode;
  collapsedUserSlot: React.ReactNode;
  notificationsSlot?: React.ReactNode;
  headerUserSlot: React.ReactNode;
  profileModalSlot?: React.ReactNode;
  children: React.ReactNode;
};

/** Shared gym backdrop rendered behind every authenticated portal workspace. */
function PortalBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden bg-zinc-950"
    >
      {/* The photo sets the mood only: darkened and muted so text and cards stay readable. */}
      <Image
        src="/images/mock/gyms/Gym.webp"
        alt=""
        fill
        priority
        sizes="100vw"
        className="object-cover object-center brightness-[0.6] saturate-[0.65]"
      />
      {/* Black scrim, darkest at the top where headings and stat cards sit. */}
      <div className="absolute inset-0 bg-gradient-to-b from-zinc-950/85 via-zinc-950/60 to-zinc-950/75" />
      {/* Vignette: pulls the eye to the middle and darkens the edges. */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_35%,rgb(9_9_11/0.65)_100%)]" />
      {/* A faint brand tint, so the dark reads as the platform's green-black, not grey. */}
      <div className="bg-brand-400/10 absolute inset-0 mix-blend-soft-light" />
      {/* Fine film grain: breaks up banding in the dark gradients. */}
      <svg className="absolute inset-0 size-full opacity-[0.12] mix-blend-overlay">
        <filter id="portal-backdrop-grain">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.9"
            numOctaves="3"
            stitchTiles="stitch"
          />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#portal-backdrop-grain)" />
      </svg>
    </div>
  );
}

/**
 * Interactive shell frame: coordinates responsive mobile drawer state and desktop sidebar collapse.
 */
export function PortalShellClient({
  locale,
  config,
  userSlot,
  collapsedUserSlot,
  notificationsSlot,
  headerUserSlot,
  profileModalSlot,
  children,
}: PortalShellClientProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <PortalProfileModalProvider onBeforeOpen={() => setMobileOpen(false)}>
      <div className="flex min-h-dvh flex-1 bg-zinc-950 text-white has-[[data-portal-full-bleed]]:h-dvh has-[[data-portal-full-bleed]]:max-h-dvh has-[[data-portal-full-bleed]]:overflow-hidden">
        <PortalSidebar
          locale={locale}
          config={config}
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((value) => !value)}
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
          userSlot={userSlot}
          collapsedUserSlot={collapsedUserSlot}
        />

        <div className="flex min-w-0 flex-1 flex-col bg-zinc-950 has-[[data-portal-full-bleed]]:min-h-0">
          <PortalHeader
            locale={locale}
            config={config}
            onOpenMobileMenu={() => setMobileOpen(true)}
            notificationsSlot={notificationsSlot}
            headerUserSlot={headerUserSlot}
          />

          <main
            id="main-content"
            tabIndex={-1}
            className="relative isolate flex-1 bg-zinc-950 p-4 focus:outline-none has-[[data-portal-full-bleed]]:flex has-[[data-portal-full-bleed]]:min-h-0 has-[[data-portal-full-bleed]]:flex-col has-[[data-portal-full-bleed]]:overflow-hidden has-[[data-portal-full-bleed]]:p-0 sm:p-6 lg:p-8"
          >
            <PortalBackdrop />
            <div className="relative z-10 mx-auto w-full max-w-6xl has-[[data-portal-full-bleed]]:flex has-[[data-portal-full-bleed]]:min-h-0 has-[[data-portal-full-bleed]]:max-w-none has-[[data-portal-full-bleed]]:flex-1 has-[[data-portal-full-bleed]]:flex-col has-[[data-portal-full-bleed]]:overflow-hidden">
              {children}
            </div>
          </main>
        </div>
      </div>

      {profileModalSlot}
    </PortalProfileModalProvider>
  );
}
