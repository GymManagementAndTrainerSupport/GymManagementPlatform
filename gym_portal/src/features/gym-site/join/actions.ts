'use server';

import { headers } from 'next/headers';
import { isMockDataEnabled } from '@/shared/lib/mock-data';
import { siteOrigin, subdomainFromHost } from '../lib/host';
import {
  getJoinCatalog,
  getJoinStatus,
  quoteJoin,
  retryJoinPayment,
  startJoin,
  type QuoteResult,
} from './api/join-api';
import { toMemberDetails, validateDetails, type DetailsDraft } from './lib/validation';
import type { JoinCatalog, JoinStatus, StartResult } from './types';

// Joining a gym (server actions). The gym is always the one whose website the request came to:
// it is resolved from the Host header here, never accepted from the browser.

const REFERENCE = /^[A-Za-z0-9_-]{16,128}$/;
const KEY = /^[0-9a-f-]{36}$/i;
/** Chapa's hosted checkout. Redirects go nowhere else. */
const CHAPA_HOSTS = new Set(['checkout.chapa.co']);

async function currentGym(): Promise<string | null> {
  return subdomainFromHost((await headers()).get('host'));
}

/** Only Chapa's checkout (or, with sample data, the gym's own sample checkout page). */
function safeCheckoutUrl(url: string, subdomain: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:' && CHAPA_HOSTS.has(parsed.hostname)) return parsed.toString();
    if (isMockDataEnabled() && parsed.origin === siteOrigin(subdomain)) return parsed.toString();
  } catch {}
  return null;
}

export async function loadJoinCatalog(): Promise<
  { ok: true; catalog: JoinCatalog } | { ok: false }
> {
  const subdomain = await currentGym();
  if (!subdomain) return { ok: false };
  try {
    return { ok: true, catalog: await getJoinCatalog(subdomain) };
  } catch (error) {
    console.error('Join catalog failed to load', error);
    return { ok: false };
  }
}

export async function requestQuote(planId: string, branchId: string | null): Promise<QuoteResult> {
  const subdomain = await currentGym();
  if (!subdomain || typeof planId !== 'string') return { ok: false, code: 'UNKNOWN' };
  return quoteJoin(subdomain, planId, typeof branchId === 'string' ? branchId : null);
}

/** Creates the member and pending membership and starts Chapa checkout. Never logs the input. */
export async function submitJoin(
  input: { quoteId: string; planId: string; branchId: string | null; details: DetailsDraft },
  idempotencyKey: string
): Promise<StartResult> {
  const subdomain = await currentGym();
  if (!subdomain || !KEY.test(idempotencyKey)) return { ok: false, code: 'UNKNOWN' };
  const fieldErrors = validateDetails(input.details);
  if (Object.keys(fieldErrors).length > 0) return { ok: false, code: 'VALIDATION', fieldErrors };

  const result = await startJoin(
    subdomain,
    {
      quoteId: input.quoteId,
      planId: input.planId,
      branchId: input.branchId,
      member: toMemberDetails(input.details),
    },
    idempotencyKey
  );
  if (!result.ok) return result;
  const checkoutUrl = safeCheckoutUrl(result.started.checkoutUrl, subdomain);
  if (!checkoutUrl) {
    console.error('Join: the backend returned a checkout URL outside Chapa');
    return { ok: false, code: 'PAYMENT_UNAVAILABLE' };
  }
  return { ok: true, started: { reference: result.started.reference, checkoutUrl } };
}

export type StatusResult =
  { ok: true; status: JoinStatus } | { ok: false; reason: 'not_found' | 'error' };

/** The payment and membership state as the backend verified it with Chapa. */
export async function checkJoinStatus(reference: string): Promise<StatusResult> {
  const subdomain = await currentGym();
  if (!subdomain || !REFERENCE.test(reference)) return { ok: false, reason: 'not_found' };
  try {
    const status = await getJoinStatus(subdomain, reference);
    return status ? { ok: true, status } : { ok: false, reason: 'not_found' };
  } catch (error) {
    console.error('Join status check failed', error);
    return { ok: false, reason: 'error' };
  }
}

/** A new Chapa checkout for the same pending membership (after a failed or cancelled payment). */
export async function retryPayment(
  reference: string,
  idempotencyKey: string
): Promise<{ ok: true; checkoutUrl: string } | { ok: false }> {
  const subdomain = await currentGym();
  if (!subdomain || !REFERENCE.test(reference) || !KEY.test(idempotencyKey)) return { ok: false };
  try {
    const { checkoutUrl } = await retryJoinPayment(subdomain, reference, idempotencyKey);
    const safe = safeCheckoutUrl(checkoutUrl, subdomain);
    return safe ? { ok: true, checkoutUrl: safe } : { ok: false };
  } catch (error) {
    console.error('Join payment retry failed', error);
    return { ok: false };
  }
}
