import Image from 'next/image';
import Link from 'next/link';
import { siteConfig } from '@/shared/config/site';
import { PlatformEmblem } from '@/shared/ui/platform-emblem';

// Platform brand shown in the public navbar, footer, and auth pages.
// Inside the public header it turns dark on the white (scrolled) bar via `header-solid`.
export function BrandLogo({ href, homeLabel }: { href: string; homeLabel: string }) {
  const { name, logo } = siteConfig;

  return (
    <Link
      href={href}
      aria-label={`${name} – ${homeLabel}`}
      className="focus-visible:outline-brand-400 inline-flex items-center gap-2.5 rounded focus-visible:outline-2 focus-visible:outline-offset-4"
    >
      {logo ? (
        <Image src={logo.src} alt="" width={logo.width} height={logo.height} preload />
      ) : (
        <>
          <PlatformEmblem className="text-brand-400 header-solid:text-brand-600 size-11 shrink-0 motion-safe:transition-colors sm:size-12" />
          <span className="header-solid:text-zinc-950 text-[22px] font-black tracking-tight whitespace-nowrap text-white motion-safe:transition-colors">
            {name}
          </span>
        </>
      )}
    </Link>
  );
}
