import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { publicRoutes } from '@/shared/config/routes';
import { siteConfig } from '@/shared/config/site';
import { defaultLocale, isLocale, type Locale } from '@/shared/i18n/config';
import { getDictionary, type PublicDictionary } from '@/shared/i18n/get-dictionary';
import { localizedPath } from '@/shared/i18n/localized-path';
import { buttonClassName } from '@/shared/ui/button';
import { Container } from '@/shared/ui/container';
import { ArrowRightIcon, BuildingIcon, CheckIcon, MapPinIcon } from '@/shared/ui/icons';
import { getPublicTrainer } from '../api/get-public-trainer';
import type { PublicTrainer } from '../types';

type ProfileDictionary = PublicDictionary['trainerProfile'];
export type TrainerProfileParams = Promise<{ locale: string; id: string }>;

const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match
  );

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join('');

async function resolve(params: TrainerProfileParams) {
  const { locale: raw, id } = await params;
  const locale: Locale = isLocale(raw) ? raw : defaultLocale;
  return { locale, slug: id, t: (await getDictionary(locale)).public.trainerProfile };
}

/** Title, description, canonical URL and sharing image from the trainer's published profile. */
export async function trainerProfileMetadata(params: TrainerProfileParams): Promise<Metadata> {
  const { locale, slug, t } = await resolve(params);
  const trainer = await getPublicTrainer(slug);
  if (!trainer) return { title: t.meta.notFound, robots: { index: false } };
  const gyms = trainer.affiliations.map((a) => a.gym.name).join(', ');
  const title = `${fill(t.meta.title, { name: trainer.name, gym: gyms })} | ${siteConfig.name}`;
  const description =
    trainer.bio ??
    fill(t.meta.description, {
      name: trainer.name,
      gym: gyms,
      specialties: trainer.specialties.join(', '),
    }).trim();
  const path = localizedPath(locale, publicRoutes.trainerDetails(trainer.slug));
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: 'profile',
      siteName: siteConfig.name,
      title,
      description,
      url: path,
      images: trainer.photo ? [{ url: trainer.photo.url, alt: trainer.photo.alt }] : undefined,
    },
  };
}

/** The public profile page (FR-DIR-08, FR-TRN-13). Only published fields; empty ones are left out. */
export async function TrainerProfileContent({ params }: { params: TrainerProfileParams }) {
  // Rendered per request: the profile can be hidden or its gym deactivated at any time.
  await connection();
  const { locale, slug, t } = await resolve(params);
  const trainer = await getPublicTrainer(slug);
  if (!trainer) notFound();
  return <TrainerProfile trainer={trainer} locale={locale} t={t} />;
}

function TrainerProfile({
  trainer,
  locale,
  t,
}: {
  trainer: PublicTrainer;
  locale: Locale;
  t: ProfileDictionary;
}) {
  const hasMain = Boolean(trainer.bio) || trainer.certifications.length > 0;
  const facts = [
    trainer.yearsOfExperience !== null && {
      term: t.experience,
      value:
        trainer.yearsOfExperience === 1
          ? t.experienceOne
          : fill(t.experienceMany, { count: trainer.yearsOfExperience }),
    },
    trainer.languages.length > 0 && { term: t.languages, value: trainer.languages.join(', ') },
  ].filter(Boolean) as { term: string; value: string }[];

  return (
    <article aria-labelledby="trainer-name">
      <header className="-mt-16 border-b border-white/10 bg-[#0b0b0b] pt-28 pb-12 lg:-mt-20 lg:pt-36 lg:pb-16">
        <Container>
          <Link
            href={localizedPath(locale, publicRoutes.trainers)}
            className="focus-visible:outline-brand-400 inline-flex min-h-11 items-center gap-2 text-sm text-white/60 hover:text-white focus-visible:outline-2"
          >
            <ArrowRightIcon className="size-4 rotate-180" />
            {t.back}
          </Link>
          <div className="mt-6 grid gap-8 md:grid-cols-[minmax(0,18rem)_1fr] md:items-end lg:gap-12">
            <div className="relative aspect-[4/5] w-full max-w-72 overflow-hidden border border-white/10 bg-[#141414]">
              {trainer.photo ? (
                <Image
                  src={trainer.photo.url}
                  alt={trainer.photo.alt}
                  fill
                  preload
                  sizes="288px"
                  className="object-cover object-top"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="font-heading text-brand-400/80 absolute inset-0 grid place-items-center bg-[radial-gradient(circle_at_30%_20%,#1f2a24,#141414_70%)] text-8xl font-semibold"
                >
                  {initials(trainer.name)}
                </span>
              )}
            </div>
            <div>
              <p className="text-brand-400 text-sm font-bold tracking-[0.14em] uppercase">
                {t.eyebrow}
              </p>
              <h1
                id="trainer-name"
                className="font-heading mt-2 text-5xl leading-none font-semibold tracking-[0.01em] text-white uppercase sm:text-6xl"
              >
                {trainer.name}
              </h1>
              <p className="mt-4 flex items-start gap-2 text-lg text-white">
                <BuildingIcon className="text-brand-400 mt-1 size-5 shrink-0" />
                {trainer.affiliations.map((a) => a.gym.name).join(' · ')}
              </p>
              {trainer.specialties.length > 0 && (
                <ul aria-label={t.specialties} className="mt-5 flex flex-wrap gap-2">
                  {trainer.specialties.map((specialty) => (
                    <li
                      key={specialty}
                      className="border-brand-400/40 text-brand-200 border px-3 py-1.5 text-sm"
                    >
                      {specialty}
                    </li>
                  ))}
                </ul>
              )}
              {facts.length > 0 && (
                <dl aria-label={t.facts} className="mt-6 flex flex-wrap gap-x-10 gap-y-3">
                  {facts.map((fact) => (
                    <div key={fact.term}>
                      <dt className="text-xs font-bold tracking-[0.14em] text-white/45 uppercase">
                        {fact.term}
                      </dt>
                      <dd className="mt-1 text-white">{fact.value}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          </div>
        </Container>
      </header>

      <Container
        className={`grid gap-12 py-14 lg:py-20 ${hasMain ? 'lg:grid-cols-[1.4fr_1fr]' : ''}`}
      >
        {hasMain && (
          <div className="space-y-12">
            {trainer.bio && (
              <section aria-labelledby="trainer-about">
                <h2
                  id="trainer-about"
                  className="font-heading text-3xl font-medium tracking-[0.02em] text-white uppercase"
                >
                  {t.about}
                </h2>
                <p className="mt-4 max-w-2xl text-lg leading-relaxed text-white/75">
                  {trainer.bio}
                </p>
              </section>
            )}
            {trainer.certifications.length > 0 && (
              <section aria-labelledby="trainer-certifications">
                <h2
                  id="trainer-certifications"
                  className="font-heading text-3xl font-medium tracking-[0.02em] text-white uppercase"
                >
                  {t.certifications}
                </h2>
                <ul className="mt-5 space-y-3">
                  {trainer.certifications.map((certification) => (
                    <li key={certification} className="flex gap-3 text-white/80">
                      <CheckIcon className="text-brand-400 mt-1 size-4 shrink-0" />
                      {certification}
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}

        <section
          aria-labelledby="trainer-gyms"
          className="self-start border border-white/10 bg-[#141414] p-6 sm:p-8"
        >
          <h2
            id="trainer-gyms"
            className="font-heading text-2xl font-medium tracking-[0.02em] text-white uppercase"
          >
            {fill(t.trainsAt, { name: trainer.name })}
          </h2>
          <ul className={`mt-6 grid gap-8 ${hasMain ? '' : 'md:grid-cols-2'}`}>
            {trainer.affiliations.map(({ gym, branches }) => (
              <li key={gym.id} className="border-l-brand-400 border-l-4 pl-5">
                <p className="text-lg font-semibold text-white">{gym.name}</p>
                {branches.length > 0 && (
                  <ul className="mt-3 space-y-2">
                    {branches.map((branch) => (
                      <li key={branch.id} className="flex gap-2 text-sm text-white/70">
                        <MapPinIcon className="text-brand-400 mt-0.5 size-4 shrink-0" />
                        <span>
                          <span className="text-white/90">{branch.name}</span>
                          {' · '}
                          {[branch.area, branch.city].filter(Boolean).join(', ')}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                {/* The platform's gym link redirects to that gym's own website. */}
                <Link
                  href={localizedPath(locale, publicRoutes.gymDetails(gym.slug))}
                  className={buttonClassName({
                    variant: 'brandOutline',
                    size: 'sm',
                    className: 'mt-4',
                  })}
                >
                  {t.visitGym}
                  <span className="sr-only">: {gym.name}</span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-8 border-t border-white/10 pt-5 text-sm text-white/55">
            {fill(t.contactNote, { name: trainer.name })}
          </p>
        </section>
      </Container>
    </article>
  );
}

/** Shown while the profile loads. */
export function TrainerProfileSkeleton() {
  return (
    <div aria-busy="true" className="-mt-16 lg:-mt-20">
      <div className="border-b border-white/10 bg-[#0b0b0b] pt-28 pb-12 lg:pt-36 lg:pb-16">
        <Container className="grid gap-8 motion-safe:animate-pulse md:grid-cols-[minmax(0,18rem)_1fr] md:items-end">
          <div className="aspect-[4/5] w-full max-w-72 bg-white/5" />
          <div className="space-y-4">
            <div className="h-4 w-24 bg-white/10" />
            <div className="h-14 w-2/3 bg-white/10" />
            <div className="h-6 w-1/3 bg-white/5" />
          </div>
        </Container>
      </div>
    </div>
  );
}

/** Not-found content for unknown, hidden or inactive-gym profiles. */
export async function TrainerProfileNotFound() {
  const t = (await getDictionary(defaultLocale)).public.trainerProfile.notFound;
  return (
    <Container className="py-24 lg:py-32">
      <h1 className="font-heading text-4xl font-semibold text-white uppercase">{t.title}</h1>
      <p className="mt-3 max-w-xl text-white/65">{t.description}</p>
      <Link
        href={localizedPath(defaultLocale, publicRoutes.trainers)}
        className={buttonClassName({ variant: 'primary', size: 'lg', className: 'mt-8' })}
      >
        {t.back}
      </Link>
    </Container>
  );
}
