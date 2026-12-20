'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { quietButton } from '../../members/components/styles';
import { changePlanStatusAction } from '../actions';
import type { WorkoutPlan } from '../types/training-plans.types';
import { primaryButton } from './plan-status';

/** Activate a draft, or archive a plan (asks first: archived plans can't be edited). */
export function PlanStatusActions({ locale, plan }: { locale: Locale; plan: WorkoutPlan }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [confirmArchive, setConfirmArchive] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const change = (status: 'ACTIVE' | 'ARCHIVED') =>
    startTransition(async () => {
      setError(null);
      const result = await changePlanStatusAction({ locale, planId: plan.id, status });
      if (!result.ok) setError(result.message);
      setConfirmArchive(false);
      router.refresh();
    });

  if (plan.status === 'ARCHIVED') return null;
  return (
    <div className="flex flex-col items-start gap-2 sm:items-end">
      <div className="flex flex-wrap gap-2">
        {plan.status === 'DRAFT' && (
          <button
            type="button"
            disabled={pending}
            onClick={() => change('ACTIVE')}
            className={primaryButton}
          >
            Activate plan
          </button>
        )}
        {confirmArchive ? (
          <>
            <button
              type="button"
              disabled={pending}
              onClick={() => change('ARCHIVED')}
              className={`${quietButton} border-rose-300/50`}
            >
              {pending ? 'Archiving…' : 'Yes, archive'}
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => setConfirmArchive(false)}
              className={quietButton}
            >
              Keep plan
            </button>
          </>
        ) : (
          <button
            type="button"
            disabled={pending}
            onClick={() => setConfirmArchive(true)}
            className={quietButton}
          >
            Archive
          </button>
        )}
      </div>
      {confirmArchive && (
        <p className="text-xs text-white/60">
          The member will no longer see it, and it can’t be edited.
        </p>
      )}
      {plan.status === 'DRAFT' && !confirmArchive && (
        <p className="text-xs text-white/60">Members only see active plans.</p>
      )}
      {error && (
        <p role="alert" className="text-xs text-rose-200">
          {error}
        </p>
      )}
    </div>
  );
}
