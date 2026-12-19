import Link from 'next/link';
import { Suspense } from 'react';
import { connection } from 'next/server';
import { SignOutButton, requirePortalSession } from '@/features/auth';
import { defaultLocale, isLocale, type Locale } from '@/shared/i18n/config';
import { getDictionary } from '@/shared/i18n/get-dictionary';
import type { Area } from '@/shared/lib/rbac';
import { LogOutIcon, UserIcon } from '@/shared/ui/icons';
import { platformFontVariables } from '@/shared/ui/platform-fonts';
import { PORTAL_CONFIGS } from './portal-config';
import { PortalShellClient } from './portal-shell-client';
import { PortalUserMenu } from './portal-user-menu';

async function SidebarUserSlot({
  area,
  locale,
  collapsed = false,
}: {
  area: Area;
  locale: Locale;
  collapsed?: boolean;
}) {
  await connection();
  const [session, dictionary] = await Promise.all([
    requirePortalSession(locale, area),
    getDictionary(locale),
  ]);
  const config = PORTAL_CONFIGS[area];
  const signOutLabel = dictionary.auth.signOut;
  const profileHref = `/${locale}/${area}/profile`;

  return (
    <PortalUserMenu
      userName={session.user.fullName}
      roleLabel={config.roleLabel}
      gymName={session.gym?.name ?? null}
      profileHref={profileHref}
      collapsed={collapsed}
      logoutSlot={
        <SignOutButton
          locale={locale}
          label={signOutLabel}
          hideLabel
          icon={<LogOutIcon className="size-4 shrink-0" />}
          className="focus-visible:outline-brand-400 grid size-8 place-items-center rounded-md text-zinc-400 motion-safe:transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2"
        />
      }
    />
  );
}

function SidebarUserFallback({ collapsed = false }: { collapsed?: boolean }) {
  if (collapsed) {
    return (
      <div className="flex flex-col items-center gap-2">
        <div className="size-9 rounded-full bg-white/10" />
        <div className="size-8 rounded-md bg-white/5" />
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2.5 px-1.5 py-1">
      <div className="size-8 shrink-0 rounded-full bg-white/10" />
      <div className="flex-1 space-y-1.5">
        <div className="h-3.5 w-24 rounded bg-white/10" />
        <div className="h-2.5 w-16 rounded bg-white/5" />
      </div>
      <div className="size-8 shrink-0 rounded-md bg-white/5" />
    </div>
  );
}

async function HeaderUserSlot({ area, locale }: { area: Area; locale: Locale }) {
  await connection();
  const session = await requirePortalSession(locale, area);
  const config = PORTAL_CONFIGS[area];

  return (
    <div className="flex items-center gap-2 sm:gap-3">
      {session.gym?.name && (
        <span className="hidden rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 text-xs font-medium text-zinc-600 md:inline-block">
          {session.gym.name}
        </span>
      )}
      <Link
        href={`/${locale}/${area}/profile`}
        className="focus-visible:outline-brand-600 flex items-center gap-2 rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-sm text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950 focus-visible:outline-2"
      >
        <UserIcon className="size-4 text-zinc-500" />
        <span className="hidden max-w-36 truncate font-medium sm:inline">
          {session.user.fullName}
        </span>
        <span className="bg-brand-500/15 text-brand-800 rounded px-1.5 py-0.5 text-[11px] font-semibold">
          {config.roleLabel}
        </span>
      </Link>
    </div>
  );
}

function HeaderUserFallback({ area }: { area: Area }) {
  const config = PORTAL_CONFIGS[area];
  return (
    <div className="flex items-center gap-2 rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-sm text-zinc-700">
      <UserIcon className="size-4 text-zinc-400" />
      <span className="bg-brand-500/15 text-brand-800 rounded px-1.5 py-0.5 text-[11px] font-semibold">
        {config.roleLabel}
      </span>
    </div>
  );
}

/**
 * Shared authenticated portal layout used by all six role portals.
 * Keeps `{children}` outside layout Suspense while isolating dynamic session and URL islands.
 */
export function PortalLayout({
  area,
  rawLocale,
  children,
}: {
  area: Area;
  rawLocale: string;
  children: React.ReactNode;
}) {
  const locale = isLocale(rawLocale) ? rawLocale : defaultLocale;

  return (
    <div
      className={`${platformFontVariables} font-display flex min-h-dvh flex-1 flex-col bg-white text-zinc-950 antialiased`}
    >
      <PortalShellClient
        locale={locale}
        area={area}
        userSlot={
          <Suspense fallback={<SidebarUserFallback />}>
            <SidebarUserSlot area={area} locale={locale} />
          </Suspense>
        }
        collapsedUserSlot={
          <Suspense fallback={<SidebarUserFallback collapsed />}>
            <SidebarUserSlot area={area} locale={locale} collapsed />
          </Suspense>
        }
        headerUserSlot={
          <Suspense fallback={<HeaderUserFallback area={area} />}>
            <HeaderUserSlot area={area} locale={locale} />
          </Suspense>
        }
      >
        {children}
      </PortalShellClient>
    </div>
  );
}
