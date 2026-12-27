'use client';

import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { RefreshCwIcon } from '@/shared/ui/icons';

/**
 * Client refresh trigger used inside portal error states.
 */
export function PortalRetryButton({ label = 'Try again' }: { label?: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => startTransition(() => router.refresh())}
      className="focus-visible:outline-brand-400 inline-flex items-center gap-2 rounded-md border border-zinc-300 bg-white px-4 py-2 text-xs font-semibold text-zinc-900 hover:bg-zinc-50 focus-visible:outline-2 disabled:opacity-50"
    >
      <RefreshCwIcon className={`size-3.5 ${pending ? 'motion-safe:animate-spin' : ''}`} />
      <span>{pending ? 'Refreshing…' : label}</span>
    </button>
  );
}
