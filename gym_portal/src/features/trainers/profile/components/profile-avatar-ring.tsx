'use client';

import { PortalAvatar } from '@/shared/layout/portal/portal-avatar';

/**
 * Circular avatar framed by the platform's multi-color conic ring inside the profile modal.
 * Opens the full-size lightbox when `onOpen` is supplied and a photo is present.
 */
export function ProfileAvatarRing({
  name,
  avatarUrl,
  sizeClass = 'size-20',
  onOpen,
}: {
  name: string;
  avatarUrl: string | null;
  sizeClass?: string;
  onOpen?: () => void;
}) {
  const ring = (
    <PortalAvatar
      key={avatarUrl ?? 'initials'}
      name={name}
      avatarUrl={avatarUrl}
      sizeClass={sizeClass}
      ring
      ringPaddingClass="p-[2.5px]"
      ringSpacerClass="bg-zinc-950"
      className="bg-brand-400/15 text-brand-300 text-xl"
    />
  );

  if (avatarUrl && onOpen) {
    return (
      <button
        type="button"
        onClick={onOpen}
        aria-label="View profile image full size"
        className="focus-visible:outline-brand-400 cursor-pointer rounded-full transition-transform hover:scale-[1.02] focus-visible:outline-2"
      >
        {ring}
      </button>
    );
  }

  return ring;
}
