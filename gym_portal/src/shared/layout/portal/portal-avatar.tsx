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
};

/**
 * Circular user avatar rendering a profile image when available, with initials fallback.
 */
export function PortalAvatar({
  name,
  avatarUrl,
  sizeClass = 'size-9',
  className = '',
}: PortalAvatarProps) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(avatarUrl) && !failed;
  const initials = initialsOf(name);

  return (
    <span
      aria-hidden="true"
      className={`relative grid shrink-0 place-items-center overflow-hidden rounded-full border text-xs font-bold tracking-wide ${sizeClass} ${className}`}
    >
      {showImage ? (
        <Image
          src={avatarUrl as string}
          alt=""
          fill
          unoptimized
          sizes="48px"
          onError={() => setFailed(true)}
          className="object-cover object-top"
        />
      ) : (
        <span>{initials}</span>
      )}
    </span>
  );
}
