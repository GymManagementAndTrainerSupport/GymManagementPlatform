'use client';

import Image from 'next/image';
import { useState } from 'react';

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

type PortalAvatarProps = {
  name: string;
  avatarUrl?: string | null;
  sizeClass?: string;
  className?: string;
  ring?: boolean;
  ringPaddingClass?: string;
  ringSpacerClass?: string;
};

/**
 * Circular user avatar rendering a profile image when available, with initials fallback.
 */
export function PortalAvatar({
  name,
  avatarUrl,
  sizeClass = 'size-9',
  className = '',
  ring = false,
  ringPaddingClass = 'p-[2px]',
  ringSpacerClass = 'bg-zinc-950',
}: PortalAvatarProps) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(avatarUrl) && !failed;
  const initials = initialsOf(name);

  const avatar = (
    <span
      aria-hidden="true"
      className={`relative grid shrink-0 place-items-center overflow-hidden rounded-full text-xs font-bold tracking-wide ${
        ring ? 'border-0' : 'border'
      } ${sizeClass} ${className}`}
    >
      {showImage ? (
        <Image
          src={avatarUrl as string}
          alt=""
          fill
          unoptimized
          sizes="96px"
          onError={() => setFailed(true)}
          className="object-cover object-top"
        />
      ) : (
        <span>{initials}</span>
      )}
    </span>
  );

  if (!ring) return avatar;

  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 rounded-full bg-[conic-gradient(from_210deg,#3ecf8e,#06b6d4,#3b82f6,#f59e0b,#84cc16,#3ecf8e)] ${ringPaddingClass}`}
    >
      <span className={`inline-flex rounded-full ${ringPaddingClass} ${ringSpacerClass}`}>
        {avatar}
      </span>
    </span>
  );
}
