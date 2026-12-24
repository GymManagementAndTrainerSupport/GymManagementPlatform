import Image from 'next/image';
import { Container } from '@/shared/ui/container';
import heroImage from '../assets/directory-hero.jpg';
import type { GymsDictionary } from './gym-card';

// Compact page header: dark photo under the transparent navbar (pulled up by the header height),
// the page title, and a slot for the search form.
export function DirectoryHero({ t, children }: { t: GymsDictionary; children: React.ReactNode }) {
  return (
    <section
      aria-labelledby="gyms-title"
      className="relative isolate -mt-16 overflow-hidden lg:-mt-20"
    >
      <Image
        src={heroImage}
        alt=""
        fill
        preload
        placeholder="blur"
        sizes="100vw"
        className="-z-20 object-cover object-[50%_60%] grayscale"
      />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-black/80" />
      <Container className="pt-28 pb-10 sm:pt-32 lg:pt-36 lg:pb-12">
        <p className="text-brand-400 text-sm font-bold tracking-[0.12em] uppercase">
          {t.hero.eyebrow}
        </p>
        <h1
          id="gyms-title"
          className="font-heading mt-3 max-w-3xl text-[2.25rem] leading-[1.05] font-semibold tracking-[0.01em] text-balance text-white uppercase sm:text-5xl lg:text-6xl"
        >
          {t.hero.title}
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-pretty text-white/70 sm:text-lg">
          {t.hero.description}
        </p>
        <div className="mt-8">{children}</div>
      </Container>
    </section>
  );
}
