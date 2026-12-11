'use server';

import { updateTag } from 'next/cache';
import { isMockDataEnabled } from '@/shared/lib/mock-data';
import { saveSiteTemplate, siteCacheTag } from '../api/gym-site-api';
import { isValidSubdomain } from '../lib/host';
import { isSiteTemplateId } from '../types';

/**
 * Saves a gym's website template and refreshes that gym's cached site. Development only (sample
 * data): the Manager Portal will do this through its authenticated API. Only the template
 * changes; the gym's content is untouched.
 */
export async function chooseTemplate(
  subdomain: string,
  template: string
): Promise<{ ok: boolean }> {
  if (!isMockDataEnabled() || !isValidSubdomain(subdomain) || !isSiteTemplateId(template))
    return { ok: false };
  try {
    await saveSiteTemplate(subdomain, template);
    updateTag(siteCacheTag(subdomain));
    return { ok: true };
  } catch {
    return { ok: false };
  }
}
