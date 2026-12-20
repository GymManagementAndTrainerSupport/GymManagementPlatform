'use client';

import Link from 'next/link';
import { PortalAvatar } from './portal-avatar';

type PortalUserMenuProps = {
  userName: string;
  avatarUrl?: string | null;
  roleLabel: string;
  gymName?: string | null;
  profileHref: string;
  collapsed?: boolean;
  logoutSlot: React.ReactNode;
};

/**
 * Compact sidebar profile summary: clickable avatar/name linking to My Profile
 * paired with a compact icon-only sign-out control.
 */
export function PortalUserMenu({
  userName,
  avatarUrl,
  roleLabel,
  gymName,
  profileHref,
  collapsed = false,
  logoutSlot,
}: PortalUserMenuProps) {
  if (collapsed) {
    return (
      <div className="flex flex-col items-center gap-2">
        <Link
          href={profileHref}
          title={`${userName} · My Profile`}
          aria-label={`${userName} — My Profile`}
          className="focus-visible:outline-brand-400 rounded-full focus-visible:outline-2"
        >
          <PortalAvatar
            name={userName}
            avatarUrl={avatarUrl}
            sizeClass="size-10"
            className="bg-brand-400/15 text-brand-300 border-brand-400/30 hover:border-brand-400 motion-safe:transition-colors"
          />
        </Link>
        {logoutSlot}
      </div>
    );
  }

  return (
    <div className="flex min-w-0 items-center gap-1">
      <Link
        href={profileHref}
        title="My Profile"
        className="focus-visible:outline-brand-400 group flex min-w-0 flex-1 items-center gap-2.5 rounded-md px-1.5 py-1 motion-safe:transition-colors hover:bg-white/[0.06] focus-visible:outline-2"
      >
        <PortalAvatar
          name={userName}
          avatarUrl={avatarUrl}
          sizeClass="size-10"
          className="bg-brand-400/15 text-brand-300 border-brand-400/30 group-hover:border-brand-400/60 motion-safe:transition-colors"
        />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-white">{userName}</p>
          <p className="truncate text-[11px] text-zinc-400">
            {gymName ? `${roleLabel} · ${gymName}` : roleLabel}
          </p>
        </div>
      </Link>

      <div className="shrink-0">{logoutSlot}</div>
    </div>
  );
}
