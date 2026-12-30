'use server';

import { updateTag } from 'next/cache';
import { requirePortalSession } from '@/features/auth';
import { siteCacheTag } from '@/features/gym-site/api/gym-site-api';
import type { SiteTemplateId } from '@/features/gym-site/types';
import type { Locale } from '@/shared/i18n/config';
import {
  ManagerWebsiteUnavailableError,
  createWebsitePreviewDraft,
  saveManagerWebsite,
} from './services/manager-website.service';
import type {
  CreatePreviewDraftResult,
  ManagerWebsiteConfig,
  SaveWebsiteResult,
} from './types/manager-website.types';

export async function saveManagerWebsiteAction(
  locale: Locale,
  input: ManagerWebsiteConfig
): Promise<SaveWebsiteResult> {
  const session = await requirePortalSession(locale, 'manager');
  const subdomain =
    session.gym?.subdomain ?? (session.gym?.id === 'mock-gym-b' ? 'sample-gym-b' : 'sample-gym-a');
  try {
    const result = await saveManagerWebsite(
      {
        gymId: session.gym?.id,
        gymName: session.gym?.name,
        subdomain,
      },
      input
    );
    if (result.ok) {
      updateTag(siteCacheTag(subdomain));
    }
    return result;
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof ManagerWebsiteUnavailableError
          ? error.message
          : 'Unable to save website changes right now. Please try again.',
    };
  }
}

export async function createWebsitePreviewDraftAction(
  locale: Locale,
  config: ManagerWebsiteConfig,
  options: { templateOverride?: SiteTemplateId; page?: string } = {}
): Promise<CreatePreviewDraftResult> {
  const session = await requirePortalSession(locale, 'manager');
  const subdomain =
    session.gym?.subdomain ?? (session.gym?.id === 'mock-gym-b' ? 'sample-gym-b' : 'sample-gym-a');
  return createWebsitePreviewDraft(
    {
      locale,
      gymId: session.gym?.id,
      gymName: session.gym?.name,
      subdomain,
    },
    config,
    options
  );
}
