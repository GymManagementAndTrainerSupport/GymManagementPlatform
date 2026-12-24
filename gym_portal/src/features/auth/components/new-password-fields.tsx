'use client';

import { useId } from 'react';
import { PasswordField } from '@/shared/ui/form-fields';
import type { NewPasswordErrors } from '../lib/validation';
import type { AuthDictionary } from './types';

/** New password and its confirmation, as used by reset and first-login pages. */
export function NewPasswordFields({
  t,
  password,
  confirm,
  onPassword,
  onConfirm,
  errors,
}: {
  t: AuthDictionary;
  password: string;
  confirm: string;
  onPassword: (value: string) => void;
  onConfirm: (value: string) => void;
  errors: NewPasswordErrors;
}) {
  const id = useId();
  return (
    <>
      <PasswordField
        id={`${id}-password`}
        name="password"
        label={t.fields.newPassword}
        value={password}
        onChange={onPassword}
        autoComplete="new-password"
        hint={t.fields.passwordHint}
        showLabel={t.fields.showPassword}
        hideLabel={t.fields.hidePassword}
        error={errors.password ? t.errors[errors.password] : undefined}
      />
      <PasswordField
        id={`${id}-confirm`}
        name="confirmPassword"
        label={t.fields.confirmPassword}
        value={confirm}
        onChange={onConfirm}
        autoComplete="new-password"
        showLabel={t.fields.showPassword}
        hideLabel={t.fields.hidePassword}
        error={errors.confirmPassword ? t.errors[errors.confirmPassword] : undefined}
      />
    </>
  );
}
