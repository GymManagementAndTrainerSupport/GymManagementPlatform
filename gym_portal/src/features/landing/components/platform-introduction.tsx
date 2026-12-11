import type { Locale } from '@/shared/i18n/config';
import type { PublicDictionary } from '@/shared/i18n/get-dictionary';
import { Container } from '@/shared/ui/container';
import { AudienceCards } from './audience-cards';
import { SectionHeader, sectionSpacing } from './section-parts';

export function PlatformIntroduction({
  locale,
  t,
}: {
  locale: Locale;
  t: PublicDictionary['home']['intro'];
}) {
  return (
    <section aria-labelledby="intro-title" className={`bg-[#121212] ${sectionSpacing}`}>
      <Container>
        <SectionHeader
          id="intro-title"
          eyebrow={t.eyebrow}
          title={t.title}
          description={t.description}
          align="center"
        />
        <div className="mt-14 lg:mt-16">
          <AudienceCards locale={locale} t={t.audiences} carousel={t.carousel} />
        </div>
      </Container>
    </section>
  );
}
