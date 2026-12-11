'use client';

import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { buttonClassName } from '@/shared/ui/button';

/** Loads the packages again (the failed request was not cached). */
export function PricingRetry({ label, busyLabel }: { label: string; busyLabel: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => startTransition(() => router.refresh())}
      className={buttonClassName({ variant: 'outline', size: 'md' })}
    >
      {pending ? busyLabel : label}
    </button>
  );
}
