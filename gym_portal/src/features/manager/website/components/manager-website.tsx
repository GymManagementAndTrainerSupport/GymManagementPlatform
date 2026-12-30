import { connection } from 'next/server';
import { requirePortalSession } from '@/features/auth';
import type { Locale } from '@/shared/i18n/config';
import { PortalErrorState } from '@/shared/layout/portal/portal-error-state';
import { portalGlassPanel } from '@/shared/layout/portal/portal-styles';
import {
  ManagerWebsiteUnavailableError,
  getManagerWebsiteData,
} from '../services/manager-website.service';
import type { ManagerWebsiteData } from '../types/manager-website.types';
import { ManagerWebsiteEditorView } from './manager-website-editor-view';
import { ManagerWebsiteTemplatesView } from './manager-website-templates-view';

async function loadWebsiteData(
  locale: Locale
): Promise<{ ok: true; data: ManagerWebsiteData } | { ok: false; message: string }> {
  await connection();
  const session = await requirePortalSession(locale, 'manager');
  const gymId = session.gym?.id;
  const subdomain =
    session.gym?.subdomain ?? (gymId === 'mock-gym-b' ? 'sample-gym-b' : 'sample-gym-a');

  try {
    const data = await getManagerWebsiteData({
      gymId,
      gymName: session.gym?.name,
      subdomain,
    });
    return { ok: true, data };
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof ManagerWebsiteUnavailableError
          ? error.message
          : 'Something went wrong while loading your gym website settings. Please try again.',
    };
  }
}

export async function ManagerWebsiteTemplatesContent({ locale }: { locale: Locale }) {
  const loaded = await loadWebsiteData(locale);
  if (!loaded.ok) {
    return (
      <div className="py-1 sm:py-2">
        <PortalErrorState title="Unable to load gym website" message={loaded.message} />
      </div>
    );
  }
  return <ManagerWebsiteTemplatesView locale={locale} data={loaded.data} />;
}

export async function ManagerWebsiteEditorContent({
  locale,
  initialTemplate,
  initialStep,
}: {
  locale: Locale;
  initialTemplate?: string;
  initialStep?: string;
}) {
  const loaded = await loadWebsiteData(locale);
  if (!loaded.ok) {
    return (
      <div className="py-1 sm:py-2">
        <PortalErrorState title="Unable to load website editor" message={loaded.message} />
      </div>
    );
  }
  return (
    <ManagerWebsiteEditorView
      locale={locale}
      data={loaded.data}
      initialTemplate={initialTemplate}
      initialStep={initialStep}
    />
  );
}

export function ManagerWebsiteSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading gym website templates"
      className="space-y-6 py-1 sm:py-2"
    >
      <div className="flex items-center justify-between border-b border-white/15 pb-4">
        <div className="h-6 w-44 animate-pulse bg-white/15" />
        <div className="flex gap-2">
          <div className="h-10 w-36 animate-pulse bg-white/10" />
          <div className="h-10 w-40 animate-pulse bg-white/20" />
        </div>
      </div>
      <div className="space-y-10">
        {Array.from({ length: 3 }, (_, index) => (
          <div
            key={index}
            className={`${portalGlassPanel} overflow-hidden rounded-lg border-2 border-white/20`}
          >
            <div className="h-10 border-b border-white/15 bg-zinc-950/90" />
            <div className="h-[260px] animate-pulse bg-white/10 sm:h-[340px] lg:h-[400px]" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function ManagerWebsiteEditorSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading website editor" className="space-y-6 py-1 sm:py-2">
      <div className="flex items-center justify-between border-b border-white/15 pb-4">
        <div className="h-9 w-40 animate-pulse bg-white/15" />
        <div className="flex gap-2">
          <div className="h-10 w-36 animate-pulse bg-white/10" />
          <div className="h-10 w-32 animate-pulse bg-white/20" />
        </div>
      </div>
      <div className={`${portalGlassPanel} h-72 animate-pulse bg-white/10`} />
      <div className={`${portalGlassPanel} h-64 animate-pulse bg-white/10`} />
    </div>
  );
}
