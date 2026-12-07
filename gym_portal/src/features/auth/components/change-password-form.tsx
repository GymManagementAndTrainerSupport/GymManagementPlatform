'use client';

import { useActionState, useId, useState } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { PasswordField } from '@/shared/ui/form-fields';
import { replaceTemporaryPassword, type ChangeState } from '../actions';
import { validateNewPassword, type NewPasswordErrors } from '../lib/validation';
import { AuthFeedback, SubmitButton } from './auth-parts';
import { NewPasswordFields } from './new-password-fields';
import type { AuthDictionary } from './types';

/** First login with a temporary password (FR-ACC-06): the member sets their own password. */
export function ChangePasswordForm({
  t,
  locale,
  next,
  gym,
}: {
  t: AuthDictionary;
  locale: Locale;
  next: string | null;
  gym: string | null;
}) {
  const id = useId();
  const [state, action] = useActionState<ChangeState, FormData>(replaceTemporaryPassword, null);
  const [current, setCurrent] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [clientErrors, setClientErrors] = useState<NewPasswordErrors | null>(null);
  const [currentMissing, setCurrentMissing] = useState(false);

  const errors: NewPasswordErrors =
    clientErrors ??
    (state?.outcome === 'weak_password' ? { password: 'passwordRule' } : (state?.errors ?? {}));
  const currentError = currentMissing
    ? t.errors.passwordRequired
    : !clientErrors && state?.wrongPassword
      ? t.errors.wrongTemporaryPassword
      : undefined;
  return (
    <form
      action={action}
      noValidate
      onSubmit={(event) => {
        const found = validateNewPassword(password, confirm);
        const missing = !current;
        if (missing || Object.keys(found).length > 0) {
          event.preventDefault();
          setClientErrors(found);
          setCurrentMissing(missing);
        } else {
          setClientErrors(null);
          setCurrentMissing(false);
        }
      }}
      className="grid gap-5"
    >
      {state?.outcome === 'error' && (
        <AuthFeedback tone="error">{t.changePassword.error}</AuthFeedback>
      )}
      <input type="hidden" name="locale" value={locale} />
      {next && <input type="hidden" name="next" value={next} />}
      {gym && <input type="hidden" name="gym" value={gym} />}
      <PasswordField
        id={`${id}-current`}
        name="currentPassword"
        label={t.fields.temporaryPassword}
        value={current}
        onChange={(value) => {
          setCurrent(value);
          setCurrentMissing(false);
        }}
        autoComplete="current-password"
        showLabel={t.fields.showPassword}
        hideLabel={t.fields.hidePassword}
        error={currentError}
      />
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
      <SubmitButton label={t.changePassword.submit} pendingLabel={t.changePassword.submitting} />
    </form>
  );
}
