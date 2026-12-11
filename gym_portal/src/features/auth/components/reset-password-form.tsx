'use client';

import { useActionState, useState } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { completeReset, type ResetState } from '../actions';
import { validateNewPassword, type NewPasswordErrors } from '../lib/validation';
import { AuthFeedback, SubmitButton } from './auth-parts';
import { NewPasswordFields } from './new-password-fields';
import { ResetLinkProblem } from './reset-link-problem';
import type { AuthDictionary } from './types';

/**
 * New password for a reset link the backend has accepted. Success only shows after the backend
 * confirms (the action then opens the "password changed" page); a link that stopped working
 * meanwhile shows why.
 */
export function ResetPasswordForm({
  t,
  locale,
  token,
  forgotHref,
}: {
  t: AuthDictionary;
  locale: Locale;
  token: string;
  forgotHref: string;
}) {
  const [state, action] = useActionState<ResetState, FormData>(completeReset, null);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [clientErrors, setClientErrors] = useState<NewPasswordErrors | null>(null);

  const outcome = state?.outcome;
  if (outcome === 'invalid' || outcome === 'expired' || outcome === 'used')
    return <ResetLinkProblem t={t} state={outcome} forgotHref={forgotHref} />;

  const errors: NewPasswordErrors =
    clientErrors ??
    (outcome === 'weak_password' ? { password: 'passwordRule' } : (state?.errors ?? {}));
  return (
    <form
      action={action}
      noValidate
      onSubmit={(event) => {
        const found = validateNewPassword(password, confirm);
        if (Object.keys(found).length > 0) {
          event.preventDefault();
          setClientErrors(found);
        } else setClientErrors(null);
      }}
      className="grid gap-5"
    >
      {outcome === 'error' && <AuthFeedback tone="error">{t.reset.error}</AuthFeedback>}
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="token" value={token} />
      <NewPasswordFields
        t={t}
        password={password}
        confirm={confirm}
        onPassword={(value) => {
          setPassword(value);
          setClientErrors(null);
        }}
        onConfirm={(value) => {
          setConfirm(value);
          setClientErrors(null);
        }}
        errors={errors}
      />
      <SubmitButton label={t.reset.submit} pendingLabel={t.reset.submitting} />
    </form>
  );
}
