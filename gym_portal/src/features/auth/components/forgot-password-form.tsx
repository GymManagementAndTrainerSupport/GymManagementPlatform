'use client';

import { useActionState, useId, useState } from 'react';
import { Field } from '@/shared/ui/form-fields';
import { sendResetLink, type ForgotState } from '../actions';
import { validateEmail, type EmailError } from '../lib/validation';
import { AuthFeedback, SubmitButton } from './auth-parts';
import type { AuthDictionary } from './types';

/**
 * Asks for a reset link. The answer is the same whether or not the address has an account, so
 * the page can't be used to find out who is registered.
 */
export function ForgotPasswordForm({ t }: { t: AuthDictionary }) {
  const id = useId();
  const [state, action] = useActionState<ForgotState, FormData>(sendResetLink, null);
  const [email, setEmail] = useState('');
  const [clientError, setClientError] = useState<EmailError | null>(null);
  const [another, setAnother] = useState<ForgotState>(null);

  if (state?.outcome === 'sent' && another !== state) {
    return (
      <div>
        <AuthFeedback tone="success" title={t.forgot.sentTitle}>
          {t.forgot.sent}
        </AuthFeedback>
        <button
          type="button"
          onClick={() => {
            setAnother(state);
            setEmail('');
          }}
          className="text-brand-400 focus-visible:outline-brand-400 min-h-11 text-sm font-semibold hover:underline focus-visible:outline-2"
        >
          {t.forgot.another}
        </button>
      </div>
    );
  }

  const error = clientError ?? (another === state ? null : (state?.error ?? null));
  return (
    <form
      action={action}
      noValidate
      onSubmit={(event) => {
        const found = validateEmail(email);
        if (found) {
          event.preventDefault();
          setClientError(found);
          document.getElementById(`${id}-email`)?.focus();
        } else setClientError(null);
      }}
      className="grid gap-5"
    >
      {another !== state && state?.outcome === 'rate_limited' && (
        <AuthFeedback tone="error">{t.forgot.rateLimited}</AuthFeedback>
      )}
      {another !== state && state?.outcome === 'unavailable' && (
        <AuthFeedback tone="error">{t.forgot.unavailable}</AuthFeedback>
      )}
      <Field
        id={`${id}-email`}
        name="email"
        type="email"
        label={t.fields.email}
        value={email}
        onChange={(value) => {
          setEmail(value);
          setClientError(null);
        }}
        autoComplete="email"
        inputMode="email"
        maxLength={254}
        required
        error={error ? t.errors[error] : undefined}
      />
      <SubmitButton label={t.forgot.submit} pendingLabel={t.forgot.submitting} />
      <p className="text-sm text-white/55">{t.forgot.phoneOnly}</p>
    </form>
  );
}
