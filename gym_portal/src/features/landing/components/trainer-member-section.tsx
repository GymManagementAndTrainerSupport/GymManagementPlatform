import Link from 'next/link';
import { publicRoutes } from '@/shared/config/routes';
import type { Locale } from '@/shared/i18n/config';
import type { PublicDictionary } from '@/shared/i18n/get-dictionary';
import { localizedPath } from '@/shared/i18n/localized-path';
import { Container } from '@/shared/ui/container';
import { ArrowRightIcon, LockIcon } from '@/shared/ui/icons';
import { RoleSwitch } from './role-switch';
import { SectionHeader, sectionSpacing } from './section-parts';

// What trainers and members get inside their (signed-in) portals.
export function TrainerMemberSection({
  locale,
  t,
}: {
  locale: Locale;
  t: PublicDictionary['home']['trainerMember'];
}) {
  return (
    <section aria-labelledby="trainer-member-title" className={`bg-[#121212] ${sectionSpacing}`}>
      <Container>
        <SectionHeader
          id="trainer-member-title"
          eyebrow={t.eyebrow}
          title={t.title}
          description={t.description}
        />

        <div className="mt-10 lg:mt-12">
          <RoleSwitch label={t.tabsLabel} trainers={t.trainers} members={t.members} />
        </div>

        <div className="mt-10 flex flex-col items-start gap-3 border-t border-white/10 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-3 text-sm text-white/55">
            <LockIcon className="text-brand-400 size-4 shrink-0" />
            {t.portalNote}
          </p>
          <Link
            href={localizedPath(locale, publicRoutes.login)}
            className="group text-brand-400 hover:text-brand-300 focus-visible:outline-brand-400 inline-flex min-h-11 shrink-0 items-center gap-2 rounded text-[13px] font-bold tracking-[0.1em] uppercase focus-visible:outline-2 focus-visible:outline-offset-4"
          >
            {t.loginCta}
            <ArrowRightIcon className="size-4 group-hover:translate-x-1 motion-safe:transition-transform" />
          </Link>
        </div>
      </Container>
    </section>
  );
}
