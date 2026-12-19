'use client';

import Link from 'next/link';

type PortalUserMenuProps = {
  userName: string;
  roleLabel: string;
  gymName?: string | null;
  profileHref: string;
  collapsed?: boolean;
  logoutSlot: React.ReactNode;
};

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/**
 * Compact sidebar profile summary: clickable avatar/name linking to My Profile
 * paired with a compact icon-only sign-out control.
 */
export function PortalUserMenu({
  userName,
  roleLabel,
  gymName,
  profileHref,
  collapsed = false,
  logoutSlot,
}: PortalUserMenuProps) {
  const initials = initialsOf(userName);

  if (collapsed) {
    return (
      <div className="flex flex-col items-center gap-2">
        <Link
          href={profileHref}
          title={`${userName} · My Profile`}
          aria-label={`${userName} — My Profile`}
          className="bg-brand-400/15 text-brand-300 border-brand-400/30 hover:border-brand-400 focus-visible:outline-brand-400 grid size-9 place-items-center rounded-full border text-xs font-bold tracking-wide motion-safe:transition-colors focus-visible:outline-2"
        >
          {initials}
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
        <div
          aria-hidden="true"
          className="bg-brand-400/15 text-brand-300 border-brand-400/30 group-hover:border-brand-400/60 grid size-8 shrink-0 place-items-center rounded-full border text-xs font-bold tracking-wide motion-safe:transition-colors"
        >
          {initials}
        </div>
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
