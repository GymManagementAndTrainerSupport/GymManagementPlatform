'use client';

import { useState } from 'react';
import type { Locale } from '@/shared/i18n/config';
import type { Area } from '@/shared/lib/rbac';
import { PortalHeader } from './portal-header';
import { PortalSidebar } from './portal-sidebar';

type PortalShellClientProps = {
  locale: Locale;
  area: Area;
  userSlot: React.ReactNode;
  collapsedUserSlot: React.ReactNode;
  headerUserSlot: React.ReactNode;
  children: React.ReactNode;
};

/**
 * Interactive shell frame: coordinates responsive mobile drawer state and desktop sidebar collapse.
 */
export function PortalShellClient({
  locale,
  area,
  userSlot,
  collapsedUserSlot,
  headerUserSlot,
  children,
}: PortalShellClientProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-dvh flex-1 bg-white text-zinc-950">
      <PortalSidebar
        locale={locale}
        area={area}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((value) => !value)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        userSlot={userSlot}
        collapsedUserSlot={collapsedUserSlot}
      />

      <div className="flex min-w-0 flex-1 flex-col bg-white">
        <PortalHeader
          locale={locale}
          area={area}
          onOpenMobileMenu={() => setMobileOpen(true)}
          headerUserSlot={headerUserSlot}
        />

        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 bg-white p-4 focus:outline-none sm:p-6 lg:p-8"
        >
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
