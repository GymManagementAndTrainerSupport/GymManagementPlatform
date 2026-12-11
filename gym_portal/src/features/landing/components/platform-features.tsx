import type { PublicDictionary } from '@/shared/i18n/get-dictionary';
import { Container } from '@/shared/ui/container';
import { FeatureExplorer } from './feature-explorer';
import { SectionHeader, sectionSpacing } from './section-parts';

export function PlatformFeatures({ t }: { t: PublicDictionary['home']['features'] }) {
  return (
    <section aria-labelledby="features-title" className={`bg-[#121212] ${sectionSpacing}`}>
      <Container>
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <SectionHeader id="features-title" eyebrow={t.eyebrow} title={t.title} />
          <p className="max-w-xs text-sm leading-relaxed text-white/50 lg:text-right">{t.note}</p>
        </div>

        <div className="mt-12 lg:mt-14">
          <FeatureExplorer items={t.items} />
        </div>
      </Container>
    </section>
  );
}
