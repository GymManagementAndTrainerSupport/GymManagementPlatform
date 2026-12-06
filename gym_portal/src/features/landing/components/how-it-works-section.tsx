import Image from 'next/image';
import Link from 'next/link';
import { publicRoutes } from '@/shared/config/routes';
import type { Locale } from '@/shared/i18n/config';
import type { PublicDictionary } from '@/shared/i18n/get-dictionary';
import { localizedPath } from '@/shared/i18n/localized-path';
import { buttonClassName } from '@/shared/ui/button';
import { Container } from '@/shared/ui/container';
import athleteImage from '../assets/how-it-works-athlete.jpg';
import { SectionHeader, sectionSpacing } from './section-parts';

// Steps on the left with big outlined numbers; a photo with a green edge bar on the right
// (desktop only, so the section stays short on phones). After the inspiration's split block.
export function HowItWorksSection({
  locale,
  t,
}: {
  locale: Locale;
  t: PublicDictionary['home']['howItWorks'];
}) {
  return (
    <section aria-labelledby="how-title" className={`bg-[#121212] ${sectionSpacing}`}>
      <Container>
        <div className="grid items-center gap-16 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <SectionHeader id="how-title" eyebrow={t.eyebrow} title={t.title} />

            <ol className="mt-10 border-t border-white/10 lg:mt-12">
              {t.steps.map((step, index) => (
                <li
                  key={step.title}
                  className="group grid grid-cols-[4.5rem_1fr] items-start gap-x-5 border-b border-white/10 py-7 sm:grid-cols-[5.5rem_1fr] sm:gap-x-7"
                >
                  <span
                    aria-hidden="true"
                    className="font-heading group-hover:text-brand-400 text-[3.25rem] leading-[0.8] font-semibold text-transparent [-webkit-text-stroke:1px_rgb(255_255_255/0.4)] group-hover:[-webkit-text-stroke-color:transparent] motion-safe:transition-colors motion-safe:duration-300 sm:text-[4rem]"
                  >
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <div>
                    <h3 className="font-heading text-2xl leading-none font-medium tracking-[0.03em] text-white uppercase">
                      <span className="sr-only">
                        {t.stepLabel} {index + 1}:{' '}
                      </span>
                      {step.title}
                    </h3>
                    <p className="mt-2.5 text-[15px] leading-relaxed text-white/60">
                      {step.description}
                    </p>
                  </div>
                </li>
              ))}
            </ol>

            <Link
              href={localizedPath(locale, publicRoutes.gyms)}
              className={buttonClassName({ variant: 'primary', size: 'lg', className: 'mt-10' })}
            >
              {t.cta}
            </Link>
          </div>

          <div className="relative hidden lg:col-span-5 lg:col-start-8 lg:block">
            <div className="relative aspect-[4/5] overflow-hidden bg-zinc-900">
              <Image
                src={athleteImage}
                alt={t.imageAlt}
                fill
                placeholder="blur"
                sizes="(min-width: 1280px) 500px, 40vw"
                className="object-cover"
              />
            </div>
            <span
              aria-hidden="true"
              className="bg-brand-400 absolute top-10 -right-4 bottom-0 w-2.5 xl:-right-5"
            />
          </div>
        </div>
      </Container>
    </section>
  );
}
