'use client';

import { useEffect, useId, useState, useTransition } from 'react';
import { signOut } from '@/features/auth/actions';
import type { Locale } from '@/shared/i18n/config';
import { portalField } from '@/shared/layout/portal/portal-styles';
import { EyeIcon, EyeOffIcon, LogOutIcon } from '@/shared/ui/icons';
import {
  type PasswordChangeFieldErrors,
  validatePasswordChangeInput,
} from '@/shared/utils/profile-rules';

const labelCls = 'mb-1.5 block text-[11px] font-semibold tracking-[0.06em] text-white/55 uppercase';

export type SharedAccountSecurityResult =
  | { ok: true; message: string }
  | { ok: false; errors?: PasswordChangeFieldErrors; message: string };

/**
 * Shared Account & Security section displaying essential role/gym/account details,
 * password change form, and sign-out control.
 */
export function SharedAccountSecuritySection({
  locale,
  accountInfo,
  onChangePassword,
  onDirtyChange,
}: {
  locale: Locale;
  accountInfo: Array<{ label: string; value: string }>;
  onChangePassword: (input: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }) => Promise<SharedAccountSecurityResult>;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const id = useId();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [errors, setErrors] = useState<PasswordChangeFieldErrors | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(
    null
  );
  const [pending, startTransition] = useTransition();

  const dirty = Boolean(currentPassword || newPassword || confirmPassword);

  useEffect(() => {
    onDirtyChange(dirty);
  }, [dirty, onDirtyChange]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const found = validatePasswordChangeInput({ currentPassword, newPassword, confirmPassword });
    if (Object.keys(found).length > 0) {
      setErrors(found);
      setFeedback({ kind: 'error', text: 'Check the highlighted password fields.' });
      return;
    }
    setErrors(null);
    setFeedback(null);

    startTransition(async () => {
      const result = await onChangePassword({
        currentPassword,
        newPassword,
        confirmPassword,
      });
      if (!result.ok) {
        setErrors(result.errors ?? null);
        setFeedback({ kind: 'error', text: result.message });
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setErrors(null);
      onDirtyChange(false);
      setFeedback({ kind: 'success', text: result.message });
    });
  };

  return (
    <div className="space-y-6">
      <dl className="grid grid-cols-2 gap-4">
        {accountInfo.map((entry) => (
          <div key={entry.label}>
            <dd className="text-sm font-medium text-white">{entry.value}</dd>
            <dt className="mt-0.5 text-xs text-white/50">{entry.label}</dt>
          </div>
        ))}
      </dl>

      <form onSubmit={handleSubmit} className="space-y-3.5 border-t border-white/10 pt-5">
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-sm font-semibold text-white">Change Password</h4>
          <button
            type="button"
            onClick={() => setShowPasswords((v) => !v)}
            className="inline-flex items-center gap-1 text-xs text-white/60 hover:text-white"
          >
            {showPasswords ? <EyeOffIcon className="size-3.5" /> : <EyeIcon className="size-3.5" />}
            <span>{showPasswords ? 'Hide' : 'Show'}</span>
          </button>
        </div>

        {feedback && (
          <p
            role={feedback.kind === 'error' ? 'alert' : 'status'}
            className={`rounded-md px-3 py-2 text-xs ${
              feedback.kind === 'error'
                ? 'bg-rose-500/15 text-rose-200'
                : 'bg-brand-400/15 text-brand-200'
            }`}
          >
            {feedback.text}
          </p>
        )}

        <div>
          <label htmlFor={`${id}-cur`} className={labelCls}>
            Current Password
          </label>
          <input
            id={`${id}-cur`}
            type={showPasswords ? 'text' : 'password'}
            autoComplete="current-password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className={`${portalField} w-full rounded-md px-3`}
          />
          {errors?.currentPassword && (
            <p className="mt-1 text-xs text-rose-300">{errors.currentPassword}</p>
          )}
        </div>

        <div>
          <label htmlFor={`${id}-new`} className={labelCls}>
            New Password
          </label>
          <input
            id={`${id}-new`}
            type={showPasswords ? 'text' : 'password'}
            autoComplete="new-password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className={`${portalField} w-full rounded-md px-3`}
          />
          <p className="mt-1 text-xs text-white/45">
            8–128 characters with at least one letter and one number.
          </p>
          {errors?.newPassword && (
            <p className="mt-1 text-xs text-rose-300">{errors.newPassword}</p>
          )}
        </div>

        <div>
          <label htmlFor={`${id}-conf`} className={labelCls}>
            Confirm Password
          </label>
          <input
            id={`${id}-conf`}
            type={showPasswords ? 'text' : 'password'}
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className={`${portalField} w-full rounded-md px-3`}
          />
          {errors?.confirmPassword && (
            <p className="mt-1 text-xs text-rose-300">{errors.confirmPassword}</p>
          )}
        </div>

        <button
          type="submit"
          disabled={pending}
          className="bg-brand-400 hover:bg-brand-300 focus-visible:outline-brand-400 inline-flex h-9 w-full items-center justify-center rounded-md px-4 text-xs font-semibold text-black focus-visible:outline-2 disabled:opacity-50"
        >
          {pending ? 'Updating…' : 'Update Password'}
        </button>
      </form>

      <form action={signOut} className="border-t border-white/10 pt-4">
        <input type="hidden" name="locale" value={locale} />
        <button
          type="submit"
          className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-md text-xs font-semibold text-rose-300 hover:bg-rose-500/10 hover:text-rose-200"
        >
          <LogOutIcon className="size-4" />
          Sign Out
        </button>
      </form>
    </div>
  );
}
