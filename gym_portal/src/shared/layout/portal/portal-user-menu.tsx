'use client';

import Link from 'next/link';
import { PortalAvatar } from './portal-avatar';
import { usePortalProfileModal } from './portal-profile-modal-context';

type PortalUserMenuProps = {
  userName: string;
  avatarUrl?: string | null;
  roleLabel: string;
  gymName?: string | null;
  subtitle?: string;
  /** When omitted, clicking opens the in-shell profile modal instead of navigating to a route. */
  profileHref?: string;
  collapsed?: boolean;
  logoutSlot: React.ReactNode;
};

/**
 * Compact sidebar profile summary: clickable avatar/name linking to My Profile
 * (or opening the profile modal when `profileHref` is omitted) paired with sign-out.
 */
export function PortalUserMenu({
  userName,
  avatarUrl,
  roleLabel,
  gymName,
  subtitle,
  profileHref,
  collapsed = false,
  logoutSlot,
}: PortalUserMenuProps) {
  const { openProfileModal } = usePortalProfileModal();

  if (collapsed) {
    const avatar = (
      <PortalAvatar
        name={userName}
        avatarUrl={avatarUrl}
        sizeClass="size-9"
        ring
        className="bg-brand-400/15 text-brand-300"
      />
    );

    return (
      <div className="flex flex-col items-center gap-2">
        {profileHref ? (
          <Link
            href={profileHref}
            title={`${userName} · My Profile`}
            aria-label={`${userName} — My Profile`}
            className="focus-visible:outline-brand-400 rounded-full focus-visible:outline-2"
          >
            {avatar}
          </Link>
        ) : (
          <button
            type="button"
            onClick={openProfileModal}
            aria-haspopup="dialog"
            title={`${userName} · My Profile`}
            aria-label={`${userName} — My Profile`}
            className="focus-visible:outline-brand-400 rounded-full focus-visible:outline-2"
          >
            {avatar}
          </button>
        )}
        {logoutSlot}
      </div>
    );
  }

  const content = (
    <>
      <PortalAvatar
        name={userName}
        avatarUrl={avatarUrl}
        sizeClass="size-9"
        ring
        className="bg-brand-400/15 text-brand-300"
      />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-white">{userName}</p>
        <p className="truncate text-[11px] text-zinc-400">
          {subtitle ?? (gymName ? `${roleLabel} · ${gymName}` : roleLabel)}
        </p>
      </div>
    </>
  );

  const linkClass =
    'focus-visible:outline-brand-400 group flex min-w-0 flex-1 items-center gap-2.5 rounded-md px-1.5 py-1 text-left motion-safe:transition-colors hover:bg-white/[0.06] focus-visible:outline-2';

  return (
    <div className="flex min-w-0 items-center gap-1">
      {profileHref ? (
        <Link href={profileHref} title="My Profile" className={linkClass}>
          {content}
        </Link>
      ) : (
        <button
          type="button"
          onClick={openProfileModal}
          aria-haspopup="dialog"
          title="My Profile"
          className={linkClass}
        >
          {content}
        </button>
      )}

      <div className="shrink-0">{logoutSlot}</div>
    </div>
  );
}

/** Header profile control button used when opening the profile modal without a separate route. */
export function PortalHeaderProfileButton({
  userName,
  avatarUrl,
}: {
  userName: string;
  avatarUrl?: string | null;
}) {
  const { openProfileModal } = usePortalProfileModal();

  return (
    <button
      type="button"
      onClick={openProfileModal}
      aria-haspopup="dialog"
      title="My Profile"
      className="group/profile focus-visible:outline-brand-400 flex items-center gap-2.5 rounded text-sm text-zinc-200 motion-safe:transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4"
    >
      <span className="hidden max-w-40 truncate font-medium sm:inline">{userName}</span>
      <PortalAvatar
        name={userName}
        avatarUrl={avatarUrl}
        sizeClass="size-10"
        ring
        ringSpacerClass="bg-black"
        className="bg-brand-400/15 text-brand-300"
      />
    </button>
  );
}
