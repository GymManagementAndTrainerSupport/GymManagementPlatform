import Link from 'next/link';
import { Suspense } from 'react';
import { connection } from 'next/server';
import { SignOutButton, requirePortalSession } from '@/features/auth';
import { defaultLocale, isLocale, type Locale } from '@/shared/i18n/config';
import { getDictionary } from '@/shared/i18n/get-dictionary';
import type { Area } from '@/shared/lib/rbac';
import { BuildingIcon, LogOutIcon } from '@/shared/ui/icons';
import { platformFontVariables } from '@/shared/ui/platform-fonts';
import { PortalAvatar } from './portal-avatar';
import { loadPortalConfig } from './load-portal-config';
import { PortalShellClient } from './portal-shell-client';
import { PortalUserMenu } from './portal-user-menu';

async function SidebarUserSlot({
  area,
  locale,
  roleLabel,
  collapsed = false,
}: {
  area: Area;
  locale: Locale;
  roleLabel: string;
  collapsed?: boolean;
}) {
  await connection();
  const [session, dictionary] = await Promise.all([
    requirePortalSession(locale, area),
    getDictionary(locale),
  ]);
  const signOutLabel = dictionary.auth.signOut;
  const profileHref = `/${locale}/${area}/profile`;

  return (
    <PortalUserMenu
      userName={session.user.fullName}
      avatarUrl={session.user.avatarUrl}
      roleLabel={roleLabel}
      gymName={session.gym?.name ?? null}
      subtitle={area === 'trainer' ? 'Profile' : undefined}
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
      <div className="size-10 shrink-0 rounded-full bg-white/10" />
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

  return (
    <div className="flex items-center gap-3">
      {session.gym?.name && (
        <>
          <span className="hidden items-center gap-1.5 text-xs font-medium text-zinc-500 group-data-[header-theme=dark]/header:text-zinc-400 md:inline-flex">
            <BuildingIcon className="size-3.5 text-zinc-400 group-data-[header-theme=dark]/header:text-zinc-500" />
            <span>{session.gym.name}</span>
          </span>
          <span
            aria-hidden="true"
            className="hidden h-4 w-px bg-zinc-200 group-data-[header-theme=dark]/header:bg-white/15 md:block"
          />
        </>
      )}
      <Link
        href={`/${locale}/${area}/profile`}
        title="My Profile"
        className="group/profile focus-visible:outline-brand-600 flex items-center gap-2.5 rounded text-sm text-zinc-700 motion-safe:transition-colors hover:text-zinc-950 focus-visible:outline-2 focus-visible:outline-offset-4 group-data-[header-theme=dark]/header:text-zinc-200 group-data-[header-theme=dark]/header:hover:text-white"
      >
        <span className="hidden max-w-40 truncate font-medium sm:inline">
          {session.user.fullName}
        </span>
        <PortalAvatar
          name={session.user.fullName}
          avatarUrl={session.user.avatarUrl}
          sizeClass="size-10"
          ring
          ringSpacerClass="bg-white group-data-[header-theme=dark]/header:bg-black"
          className="bg-brand-500/10 text-brand-700 group-data-[header-theme=dark]/header:bg-brand-400/15 group-data-[header-theme=dark]/header:text-brand-300"
        />
      </Link>
    </div>
  );
}

function HeaderUserFallback() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="hidden h-3.5 w-24 rounded bg-zinc-200 group-data-[header-theme=dark]/header:bg-white/15 sm:block" />
      <div className="size-11 rounded-full bg-zinc-200 group-data-[header-theme=dark]/header:bg-white/15" />
    </div>
  );
}

/**
 * Shared authenticated portal layout used by all six role portals.
 * Keeps `{children}` outside layout Suspense while isolating dynamic session and URL islands.
 */
export async function PortalLayout({
  area,
  rawLocale,
  children,
}: {
  area: Area;
  rawLocale: string;
  children: React.ReactNode;
}) {
  const locale = isLocale(rawLocale) ? rawLocale : defaultLocale;
  const config = await loadPortalConfig(area);
  const surfaceClass =
    area === 'trainer' ? 'bg-zinc-950 text-white' : 'bg-white text-zinc-950';

  return (
    <div
      data-portal-area={area}
      className={`${platformFontVariables} font-display flex min-h-dvh flex-1 flex-col antialiased has-[[data-portal-full-bleed]]:h-dvh has-[[data-portal-full-bleed]]:max-h-dvh has-[[data-portal-full-bleed]]:overflow-hidden ${surfaceClass}`}
    >
      <PortalShellClient
        locale={locale}
        config={config}
        userSlot={
          <Suspense fallback={<SidebarUserFallback />}>
            <SidebarUserSlot area={area} locale={locale} roleLabel={config.roleLabel} />
          </Suspense>
        }
        collapsedUserSlot={
          <Suspense fallback={<SidebarUserFallback collapsed />}>
            <SidebarUserSlot area={area} locale={locale} roleLabel={config.roleLabel} collapsed />
          </Suspense>
        }
        headerUserSlot={
          <Suspense fallback={<HeaderUserFallback />}>
            <HeaderUserSlot area={area} locale={locale} />
          </Suspense>
        }
      >
        {children}
      </PortalShellClient>
    </div>
  );
}
