'use client';

import { useActionState, useId, useState } from 'react';
import { submitJoinInquiry, type InquiryField, type InquiryState } from '../actions/join-inquiry';
import type { GymSiteDictionary } from '../lib/site-context';

export type FormStyles = {
  form: string;
  label: string;
  optional: string;
  input: string;
  error: string;
  button: string;
  note: string;
  alert: string;
  success: string;
  successTitle: string;
  secondaryButton: string;
};

const fill = (template: string, values: Record<string, string>) =>
  template.replace(/\{(\w+)\}/g, (match, key: string) => values[key] ?? match);

/**
 * Join inquiry form (FR-GYM-09). Sent to the gym whose website this is; the branch list holds
 * only that gym's branches. The submit button is disabled while sending, so it can't be sent twice.
 */
export function JoinInquiryForm(props: {
  subdomain: string;
  gymName: string;
  branches: { id: string; name: string }[];
  defaultBranchId?: string;
  t: GymSiteDictionary['form'];
  styles: FormStyles;
}) {
  // A new key after success starts a fresh, empty form.
  const [round, setRound] = useState(0);
  return <InquiryForm key={round} {...props} onAgain={() => setRound((n) => n + 1)} />;
}

function InquiryForm({
  subdomain,
  gymName,
  branches,
  defaultBranchId,
  t,
  styles,
  onAgain,
}: Parameters<typeof JoinInquiryForm>[0] & { onAgain: () => void }) {
  const id = useId();
  const [state, action, pending] = useActionState<InquiryState, FormData>(
    submitJoinInquiry.bind(null, subdomain),
    { status: 'idle' }
  );
  const values = state.status === 'invalid' || state.status === 'error' ? state.values : null;
  const invalid = (field: InquiryField) =>
    state.status === 'invalid' && state.errors.includes(field);
  const describe = (field: InquiryField) => (invalid(field) ? `${id}-${field}-error` : undefined);
  const error = (field: InquiryField) =>
    invalid(field) ? (
      <p id={`${id}-${field}-error`} className={styles.error}>
        {t.errors[field]}
      </p>
    ) : null;

  if (state.status === 'sent') {
    return (
      <div role="status" className={styles.success}>
        <p className={styles.successTitle}>{t.successTitle}</p>
        <p>{fill(t.success, { gym: gymName })}</p>
        <button type="button" onClick={onAgain} className={styles.secondaryButton}>
          {t.another}
        </button>
      </div>
    );
  }

  return (
    <form action={action} aria-label={t.title} className={styles.form}>
      {state.status === 'error' && (
        <p role="alert" className={styles.alert}>
          {t.error}
        </p>
      )}
      <div>
        <label htmlFor={`${id}-name`} className={styles.label}>
          {t.fullName}
        </label>
        <input
          id={`${id}-name`}
          name="fullName"
          defaultValue={values?.fullName}
          required
          minLength={2}
          maxLength={100}
          autoComplete="name"
          aria-invalid={invalid('fullName') || undefined}
          aria-describedby={describe('fullName')}
          className={styles.input}
        />
        {error('fullName')}
      </div>
      <div>
        <label htmlFor={`${id}-phone`} className={styles.label}>
          {t.phone}
        </label>
        <input
          id={`${id}-phone`}
          name="phone"
          defaultValue={values?.phone}
          type="tel"
          required
          autoComplete="tel"
          inputMode="tel"
          aria-invalid={invalid('phone') || undefined}
          aria-describedby={describe('phone')}
          className={styles.input}
        />
        {error('phone')}
      </div>
      <div>
        <label htmlFor={`${id}-email`} className={styles.label}>
          {t.email} <span className={styles.optional}>({t.optional})</span>
        </label>
        <input
          id={`${id}-email`}
          name="email"
          defaultValue={values?.email}
          type="email"
          autoComplete="email"
          aria-invalid={invalid('email') || undefined}
          aria-describedby={describe('email')}
          className={styles.input}
        />
        {error('email')}
      </div>
      {branches.length > 1 && (
        <div>
          <label htmlFor={`${id}-branch`} className={styles.label}>
            {t.branch} <span className={styles.optional}>({t.optional})</span>
          </label>
          <select
            id={`${id}-branch`}
            name="branchId"
            defaultValue={values?.branchId ?? defaultBranchId ?? ''}
            aria-invalid={invalid('branch') || undefined}
            aria-describedby={describe('branch')}
            className={styles.input}
          >
            <option value="">{t.anyBranch}</option>
            {branches.map((branch) => (
              <option key={branch.id} value={branch.id}>
                {branch.name}
              </option>
            ))}
          </select>
          {error('branch')}
        </div>
      )}
      <div>
        <label htmlFor={`${id}-message`} className={styles.label}>
          {t.message} <span className={styles.optional}>({t.optional})</span>
        </label>
        <textarea
          id={`${id}-message`}
          name="message"
          defaultValue={values?.message}
          rows={4}
          maxLength={1000}
          placeholder={t.messagePlaceholder}
          aria-invalid={invalid('message') || undefined}
          aria-describedby={describe('message')}
          className={`${styles.input} h-auto py-3`}
        />
        {error('message')}
      </div>
      {/* Spam trap: hidden from people and assistive technology. */}
      <div aria-hidden="true" className="absolute -left-[9999px] size-px overflow-hidden">
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <button type="submit" disabled={pending} className={styles.button}>
        {pending ? t.sending : t.submit}
      </button>
      <p className={styles.note}>{fill(t.privacy, { gym: gymName })}</p>
    </form>
  );
}
