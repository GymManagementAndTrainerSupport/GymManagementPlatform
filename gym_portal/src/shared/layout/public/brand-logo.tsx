import Image from 'next/image';
import Link from 'next/link';
import { siteConfig } from '@/shared/config/site';

// Platform brand: the configured logo if there is one, otherwise a plain text wordmark.
// Inside the public header it turns dark on the white (scrolled) bar via `header-solid`.
export function BrandLogo({ href, homeLabel }: { href: string; homeLabel: string }) {
  const { name, logo } = siteConfig;

  return (
    <Link
      href={href}
      aria-label={`${name} – ${homeLabel}`}
      className="focus-visible:outline-brand-400 inline-flex items-center rounded focus-visible:outline-2 focus-visible:outline-offset-4"
    >
      {logo ? (
        <Image src={logo.src} alt="" width={logo.width} height={logo.height} preload />
      ) : (
        <span className="header-solid:text-zinc-950 text-[22px] font-black tracking-tight whitespace-nowrap text-white motion-safe:transition-colors">
          {name}
        </span>
      )}
    </Link>
  );
}
