import Link from 'next/link';
import { Suspense } from 'react';
import { connection } from 'next/server';
import { SignOutButton, requirePortalSession } from '@/features/auth';
import { DeskProfileModalHost, getDeskProfileData } from '@/features/desk/profile';
import { getManagerProfileData, ManagerProfileModalHost } from '@/features/manager/profile';
import { getMemberProfileData, MemberProfileModalHost } from '@/features/members/profile';
import { getUserNotifications, PortalNotificationsTrigger } from '@/features/notifications';
import { defaultLocale, isLocale, type Locale } from '@/shared/i18n/config';
import { getDictionary } from '@/shared/i18n/get-dictionary';
import type { Area } from '@/shared/lib/rbac';
import { BellIcon, BuildingIcon, LogOutIcon } from '@/shared/ui/icons';
import { platformFontVariables } from '@/shared/ui/platform-fonts';
import { PortalAvatar } from './portal-avatar';
import type { PortalConfig } from './portal-config-shared';
import { PortalShellClient } from './portal-shell-client';
import { PortalHeaderProfileButton, PortalUserMenu } from './portal-user-menu';

function usesModalProfile(area: Area): boolean {
  return area === 'member' || area === 'desk' || area === 'manager';
}

async function resolveProfileDisplay(
  area: Area,
  session: Awaited<ReturnType<typeof requirePortalSession>>
) {
  if (area === 'member') {
    try {
      const data = await getMemberProfileData({
        memberId: session.user.id,
        gymId: session.gym?.id,
        gymName: session.gym?.name ?? null,
        sessionFullName: session.user.fullName,
        sessionAvatarUrl: session.user.avatarUrl,
      });
      return {
        fullName: data.profile.personal.fullName,
        avatarUrl: data.profile.avatarUrl,
      };
    } catch {
      return {
        fullName: session.user.fullName,
        avatarUrl: session.user.avatarUrl,
      };
    }
  }

  if (area === 'desk') {
    try {
      const data = await getDeskProfileData({
        receptionistId: session.user.id,
        gymId: session.gym?.id,
        gymName: session.gym?.name ?? null,
        sessionFullName: session.user.fullName,
        sessionAvatarUrl: session.user.avatarUrl,
      });
      return {
        fullName: data.profile.personal.fullName,
        avatarUrl: data.profile.avatarUrl,
      };
    } catch {
      return {
        fullName: session.user.fullName,
        avatarUrl: session.user.avatarUrl,
      };
    }
  }

  if (area === 'manager') {
    try {
      const data = await getManagerProfileData({
        managerId: session.user.id,
        gymId: session.gym?.id,
        gymName: session.gym?.name ?? null,
        sessionFullName: session.user.fullName,
        sessionAvatarUrl: session.user.avatarUrl,
      });
      return {
        fullName: data.profile.personal.fullName,
        avatarUrl: data.profile.avatarUrl,
      };
    } catch {
      return {
        fullName: session.user.fullName,
        avatarUrl: session.user.avatarUrl,
      };
    }
  }

  return {
    fullName: session.user.fullName,
    avatarUrl: session.user.avatarUrl,
  };
}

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
  const display = await resolveProfileDisplay(area, session);
  const profileHref = usesModalProfile(area) ? undefined : `/${locale}/${area}/profile`;

  return (
    <PortalUserMenu
      userName={display.fullName}
      avatarUrl={display.avatarUrl}
      roleLabel={roleLabel}
      gymName={session.gym?.name ?? null}
      subtitle="Profile"
      profileHref={profileHref}
      collapsed={collapsed}
      logoutSlot={
        <SignOutButton
          locale={locale}
          label={signOutLabel}
          hideLabel
          icon={<LogOutIcon className="size-4 shrink-0" />}
          className="focus-visible:outline-brand-400 grid size-8 place-items-center rounded-md text-zinc-400 hover:bg-white/10 hover:text-white focus-visible:outline-2 motion-safe:transition-colors"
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

async function HeaderNotificationsSlot({ area, locale }: { area: Area; locale: Locale }) {
  await connection();
  const session = await requirePortalSession(locale, area);
  const initialData = await getUserNotifications({
    userId: session.user.id,
    area,
    gymId: session.gym?.id ?? null,
  });

  return <PortalNotificationsTrigger locale={locale} area={area} initialData={initialData} />;
}

function HeaderNotificationsFallback() {
  return (
    <span
      aria-hidden="true"
      className="grid size-9 place-items-center rounded-md border border-white/15 text-zinc-500"
    >
      <BellIcon className="size-4" />
    </span>
  );
}

async function MemberProfileSlot({ locale }: { locale: Locale }) {
  await connection();
  const session = await requirePortalSession(locale, 'member');

  let initialData: Awaited<ReturnType<typeof getMemberProfileData>> | null = null;
  try {
    initialData = await getMemberProfileData({
      memberId: session.user.id,
      gymId: session.gym?.id,
      gymName: session.gym?.name ?? null,
      sessionFullName: session.user.fullName,
      sessionAvatarUrl: session.user.avatarUrl,
    });
  } catch {
    return null;
  }

  return <MemberProfileModalHost locale={locale} initialData={initialData} />;
}

async function DeskProfileSlot({ locale }: { locale: Locale }) {
  await connection();
  const session = await requirePortalSession(locale, 'desk');

  let initialData: Awaited<ReturnType<typeof getDeskProfileData>> | null = null;
  try {
    initialData = await getDeskProfileData({
      receptionistId: session.user.id,
      gymId: session.gym?.id,
      gymName: session.gym?.name ?? null,
      sessionFullName: session.user.fullName,
      sessionAvatarUrl: session.user.avatarUrl,
    });
  } catch {
    return null;
  }

  return <DeskProfileModalHost locale={locale} initialData={initialData} />;
}

async function ManagerProfileSlot({ locale }: { locale: Locale }) {
  await connection();
  const session = await requirePortalSession(locale, 'manager');

  let initialData: Awaited<ReturnType<typeof getManagerProfileData>> | null = null;
  try {
    initialData = await getManagerProfileData({
      managerId: session.user.id,
      gymId: session.gym?.id,
      gymName: session.gym?.name ?? null,
      sessionFullName: session.user.fullName,
      sessionAvatarUrl: session.user.avatarUrl,
    });
  } catch {
    return null;
  }

  return <ManagerProfileModalHost locale={locale} initialData={initialData} />;
}

async function HeaderUserSlot({ area, locale }: { area: Area; locale: Locale }) {
  await connection();
  const session = await requirePortalSession(locale, area);
  const display = await resolveProfileDisplay(area, session);

  return (
    <div className="flex items-center gap-3">
      {session.gym?.name && (
        <>
          <span className="hidden items-center gap-1.5 text-xs font-medium text-zinc-400 md:inline-flex">
            <BuildingIcon className="size-3.5 text-zinc-500" />
            <span>{session.gym.name}</span>
          </span>
          <span aria-hidden="true" className="hidden h-4 w-px bg-white/15 md:block" />
        </>
      )}
      {usesModalProfile(area) ? (
        <PortalHeaderProfileButton userName={display.fullName} avatarUrl={display.avatarUrl} />
      ) : (
        <Link
          href={`/${locale}/${area}/profile`}
          title="My Profile"
          className="group/profile focus-visible:outline-brand-400 flex items-center gap-2.5 rounded text-sm text-zinc-200 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 motion-safe:transition-colors"
        >
          <span className="hidden max-w-40 truncate font-medium sm:inline">{display.fullName}</span>
          <PortalAvatar
            name={display.fullName}
            avatarUrl={display.avatarUrl}
            sizeClass="size-10"
            ring
            ringSpacerClass="bg-black"
            className="bg-brand-400/15 text-brand-300"
          />
        </Link>
      )}
    </div>
  );
}

function HeaderUserFallback() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="hidden h-3.5 w-24 rounded bg-white/15 sm:block" />
      <div className="size-11 rounded-full bg-white/15" />
    </div>
  );
}

/**
 * Shared authenticated portal layout used by all six role portals.
 * Stays synchronous so `{children}` is never gated behind an async boundary;
 * session-dependent sidebar and header slots stream inside their own `<Suspense>` bounds.
 */
export function PortalLayout({
  config,
  rawLocale,
  children,
}: {
  config: PortalConfig;
  rawLocale: string;
  children: React.ReactNode;
}) {
  const area = config.area;
  const locale = isLocale(rawLocale) ? rawLocale : defaultLocale;

  return (
    <div
      data-portal-area={area}
      className={`${platformFontVariables} font-display flex min-h-dvh flex-1 flex-col bg-zinc-950 text-white antialiased has-[[data-portal-full-bleed]]:h-dvh has-[[data-portal-full-bleed]]:max-h-dvh has-[[data-portal-full-bleed]]:overflow-hidden`}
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
        notificationsSlot={
          config.showNotifications ? (
            <Suspense fallback={<HeaderNotificationsFallback />}>
              <HeaderNotificationsSlot area={area} locale={locale} />
            </Suspense>
          ) : null
        }
        headerUserSlot={
          <Suspense fallback={<HeaderUserFallback />}>
            <HeaderUserSlot area={area} locale={locale} />
          </Suspense>
        }
        profileModalSlot={
          area === 'member' ? (
            <Suspense fallback={null}>
              <MemberProfileSlot locale={locale} />
            </Suspense>
          ) : area === 'desk' ? (
            <Suspense fallback={null}>
              <DeskProfileSlot locale={locale} />
            </Suspense>
          ) : area === 'manager' ? (
            <Suspense fallback={null}>
              <ManagerProfileSlot locale={locale} />
            </Suspense>
          ) : null
        }
      >
        {children}
      </PortalShellClient>
    </div>
  );
}
