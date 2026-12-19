'use client';

import Link from 'next/link';
import { useActionState, useEffect, useId, useState } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { Field, PasswordField } from '@/shared/ui/form-fields';
import { signIn, type LoginState } from '../actions';
import type { DemoAccountHint } from '../api/mock/demo-accounts';
import { validateLogin, type LoginErrors } from '../lib/validation';
import { AuthFeedback, SubmitButton } from './auth-parts';
import type { AuthDictionary } from './types';

/** "45 seconds", "1 minute", "3 minutes". */
export function waitText(ms: number, t: AuthDictionary['time']): string {
  const seconds = Math.max(1, Math.ceil(ms / 1000));
  if (seconds < 60) return t.seconds.replace('{n}', String(seconds));
  const minutes = Math.ceil(seconds / 60);
  return minutes === 1 ? t.minute : t.minutes.replace('{n}', String(minutes));
}

/**
 * Email or phone and password, posted to the `signIn` server action. The browser never sees a
 * token: on success the action stores the session in HttpOnly cookies and moves on.
 */
export function LoginForm({
  locale,
  t,
  next,
  gym,
  forgotHref,
  demoAccounts,
}: {
  locale: Locale;
  t: AuthDictionary;
  next: string | null;
  gym: string | null;
  forgotHref: string;
  demoAccounts?: DemoAccountHint[];
}) {
  const id = useId();
  const [state, action] = useActionState<LoginState, FormData>(signIn, null);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [clientErrors, setClientErrors] = useState<LoginErrors | null>(null);
  const [now, setNow] = useState(() => Date.now());

  // Rate limited: count down to when the backend accepts attempts again.
  const retryAt = state?.failure === 'TOO_MANY_ATTEMPTS' ? (state.retryAt ?? null) : null;
  useEffect(() => {
    if (!retryAt) return;
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [retryAt]);
  const waitMs = retryAt ? retryAt - now : 0;
  const locked = waitMs > 0;

  const errors = clientErrors ?? state?.errors ?? {};
  const message = (key: string | undefined) =>
    key ? t.errors[key as keyof AuthDictionary['errors']] : undefined;

  const failure = state?.failure;
  const failureText =
    failure === 'INVALID_CREDENTIALS'
      ? t.errors.invalidCredentials
      : failure === 'ACCOUNT_DEACTIVATED'
        ? t.errors.deactivated
        : failure === 'TOO_MANY_ATTEMPTS'
          ? locked
            ? t.errors.tooManyAttemptsFor.replace('{time}', waitText(waitMs, t.time))
            : retryAt
              ? null
              : t.errors.tooManyAttempts
          : failure
            ? t.errors.unavailable
            : null;

  return (
    <form
      action={action}
      noValidate
      onSubmit={(event) => {
        const found = validateLogin(identifier, password);
        if (Object.keys(found).length > 0) {
          event.preventDefault();
          setClientErrors(found);
          const first = found.identifier ? `${id}-identifier` : `${id}-password`;
          document.getElementById(first)?.focus();
          return;
        }
        setClientErrors(null);
      }}
      className="grid gap-5"
    >
      {failureText && <AuthFeedback tone="error">{failureText}</AuthFeedback>}
      <input type="hidden" name="locale" value={locale} />
      {next && <input type="hidden" name="next" value={next} />}
      {gym && <input type="hidden" name="gym" value={gym} />}

      <Field
        id={`${id}-identifier`}
        name="identifier"
        label={t.fields.identifier}
        placeholder={t.fields.identifierPlaceholder}
        value={identifier}
        onChange={(value) => {
          setIdentifier(value);
          if (clientErrors?.identifier) setClientErrors({ ...clientErrors, identifier: undefined });
        }}
        autoComplete="username"
        inputMode="email"
        maxLength={254}
        required
        error={message(errors.identifier)}
      />
      <div>
        <PasswordField
          id={`${id}-password`}
          name="password"
          label={t.fields.password}
          value={password}
          onChange={(value) => {
            setPassword(value);
            if (clientErrors?.password) setClientErrors({ ...clientErrors, password: undefined });
          }}
          autoComplete="current-password"
          showLabel={t.fields.showPassword}
          hideLabel={t.fields.hidePassword}
          error={message(errors.password)}
        />
        <p className="mt-2 text-right">
          <Link
            href={forgotHref}
            className="text-brand-400 focus-visible:outline-brand-400 inline-flex min-h-11 items-center text-sm font-semibold hover:underline focus-visible:outline-2"
          >
            {t.login.forgot}
          </Link>
        </p>
      </div>
      <SubmitButton label={t.login.submit} pendingLabel={t.login.submitting} disabled={locked} />
      {demoAccounts && demoAccounts.length > 0 && (
        <section
          aria-label={t.demo.title}
          className="mt-2 rounded border border-white/15 bg-white/[0.03] p-4"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold tracking-[0.12em] text-white/80 uppercase">
              {t.demo.title}
            </p>
            <span className="border-brand-400/35 bg-brand-400/10 text-brand-300 rounded border px-2 py-0.5 text-[10px] font-bold tracking-wider uppercase">
              {t.demo.badge}
            </span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-white/55">{t.demo.description}</p>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {demoAccounts.map((account) => {
              const selected = identifier.trim().toLowerCase() === account.email;
              return (
                <button
                  key={account.email}
                  type="button"
                  onClick={() => {
                    setIdentifier(account.email);
                    setPassword(account.password);
                    setClientErrors(null);
                  }}
                  className={`focus-visible:outline-brand-400 rounded border px-2.5 py-2 text-left text-xs motion-safe:transition-colors focus-visible:outline-2 ${
                    selected
                      ? 'border-brand-400 bg-brand-400/15 text-white'
                      : 'border-white/15 bg-black/40 text-white/80 hover:border-white/35 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <span className="block font-semibold">{account.roleLabel}</span>
                  <span className="mt-0.5 block truncate text-[11px] text-white/50">
                    {account.email}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </form>
  );
}
