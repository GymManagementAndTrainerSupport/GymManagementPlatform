import Link from 'next/link';
import { buttonClassName } from '@/shared/ui/button';
import type { ResetTokenState } from '../types';
import { AuthFeedback } from './auth-parts';
import type { AuthDictionary } from './types';

/** An unusable reset link (invalid, expired or already used), with the way to a new one. */
export function ResetLinkProblem({
  t,
  state,
  forgotHref,
}: {
  t: AuthDictionary;
  state: Exclude<ResetTokenState, 'valid'>;
  forgotHref: string;
}) {
  const copy = {
    invalid: [t.reset.invalidTitle, t.reset.invalid],
    expired: [t.reset.expiredTitle, t.reset.expired],
    used: [t.reset.usedTitle, t.reset.used],
  }[state];
  return (
    <div>
      <AuthFeedback tone="error" title={copy[0]}>
        {copy[1]}
      </AuthFeedback>
      <Link href={forgotHref} className={buttonClassName({ size: 'lg', className: 'w-full' })}>
        {t.reset.requestNew}
      </Link>
    </div>
  );
}
