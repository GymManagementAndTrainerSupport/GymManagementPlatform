import Image from 'next/image';
import Link from 'next/link';
import type { SiteBranch, SiteImage } from '../types';

/** The gym's logo when it has one, otherwise its name set in the template's display face. */
export function BrandMark({
  name,
  logo,
  href,
  homeLabel,
  className = '',
  logoClassName = 'h-10 w-auto',
  textClassName,
}: {
  name: string;
  logo: SiteImage | null;
  href: string;
  homeLabel: string;
  className?: string;
  logoClassName?: string;
  textClassName: string;
}) {
  return (
    <Link
      href={href}
      aria-label={`${name}, ${homeLabel}`}
      className={`inline-flex shrink-0 items-center gap-3 ${className}`}
    >
      {logo && (
        <Image
          src={logo.url}
          alt=""
          width={80}
          height={80}
          unoptimized={logo.url.endsWith('.svg') || logo.url.startsWith('data:')}
          className={logoClassName}
        />
      )}
      <span className={textClassName}>{name}</span>
    </Link>
  );
}

/**
 * Map of one branch from OpenStreetMap's embeddable map (no script on our side), with a directions
 * link. Only rendered for branches that published coordinates; never estimated.
 */
export function BranchMap({
  branch,
  title,
  directions,
  className = '',
  linkClassName,
}: {
  branch: SiteBranch & { coordinates: NonNullable<SiteBranch['coordinates']> };
  title: string;
  directions: string;
  className?: string;
  linkClassName: string;
}) {
  const { lat, lng } = branch.coordinates;
  const d = 0.006;
  const bbox = [lng - d, lat - d, lng + d, lat + d].map((n) => n.toFixed(5)).join(',');
  return (
    <div className={className}>
      <iframe
        title={title}
        src={`https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat}%2C${lng}`}
        loading="lazy"
        className="aspect-[4/3] w-full border-0"
      />
      <a
        href={`https://www.openstreetmap.org/directions?to=${lat}%2C${lng}`}
        target="_blank"
        rel="noopener noreferrer"
        className={linkClassName}
      >
        {directions}
      </a>
    </div>
  );
}

export const hasCoordinates = (
  branch: SiteBranch
): branch is SiteBranch & { coordinates: NonNullable<SiteBranch['coordinates']> } =>
  branch.coordinates !== null;
