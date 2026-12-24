// ⚠️ DEVELOPMENT ONLY — a stand-in for Chapa's hosted checkout while the backend has no payments.
// Shown only with sample data on (the route 404s otherwise, and the proxy blocks it). It charges
// nothing and is clearly labelled. Delete with the rest of api/mock once Chapa is wired.
import { headers } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import { connection } from 'next/server';
import { isMockDataEnabled } from '@/shared/lib/mock-data';
import { formatPrice } from '@/shared/utils/format-price';
import { siteOrigin, subdomainFromHost } from '../../../lib/host';
import { mockCheckoutDetails, mockCompleteCheckout, type MockOutcome } from './mock-join';

const OUTCOMES: MockOutcome[] = ['paid', 'failed', 'cancelled'];

async function completeSampleCheckout(formData: FormData) {
  'use server';
  if (!isMockDataEnabled()) notFound();
  const subdomain = subdomainFromHost((await headers()).get('host'));
  const reference = formData.get('ref');
  const outcome = formData.get('outcome');
  if (!subdomain || typeof reference !== 'string') notFound();
  if (OUTCOMES.includes(outcome as MockOutcome))
    await mockCompleteCheckout(subdomain, reference, outcome as MockOutcome);
  // Where Chapa's return_url would send the visitor.
  redirect(`${siteOrigin(subdomain)}/?join=payment&ref=${encodeURIComponent(reference)}`);
}

export async function SampleCheckout({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  if (!isMockDataEnabled()) notFound();
  const subdomain = subdomainFromHost((await headers()).get('host'));
  const { ref } = await searchParams;
  const details =
    subdomain && typeof ref === 'string' ? await mockCheckoutDetails(subdomain, ref) : null;

  const button =
    'inline-flex min-h-12 items-center justify-center px-5 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900';
  return (
    <main className="min-h-dvh bg-zinc-100 px-5 py-10 font-sans text-zinc-900">
      <div className="mx-auto max-w-md border border-zinc-300 bg-white">
        <p role="note" className="border-b-4 border-amber-500 bg-amber-100 px-5 py-4 text-sm">
          <strong>Sample payment page — development only.</strong> This is not Chapa and nothing is
          charged. It stands in for Chapa&apos;s checkout until the backend supports payments.
        </p>
        {details ? (
          <form action={completeSampleCheckout} className="grid gap-6 p-6">
            <input type="hidden" name="ref" value={ref} />
            <div>
              <p className="text-sm text-zinc-500">Sample payment to</p>
              <h1 className="text-2xl font-bold">{details.gymName}</h1>
              <p className="mt-4 text-sm text-zinc-500">Amount</p>
              <p className="text-3xl font-bold">
                {formatPrice(details.total, details.currency, 'en')}
              </p>
            </div>
            <div className="grid gap-3">
              <button
                name="outcome"
                value="paid"
                className={`${button} bg-zinc-900 text-white hover:bg-zinc-700`}
              >
                Simulate successful payment
              </button>
              <button
                name="outcome"
                value="failed"
                className={`${button} border border-zinc-400 hover:bg-zinc-50`}
              >
                Simulate failed payment
              </button>
              <button
                name="outcome"
                value="cancelled"
                className={`${button} border border-zinc-400 hover:bg-zinc-50`}
              >
                Cancel and return to the gym
              </button>
            </div>
          </form>
        ) : (
          <p className="p-6">This sample payment doesn&apos;t exist or is already completed.</p>
        )}
      </div>
    </main>
  );
}
