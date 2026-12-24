'use client';

import { useId } from 'react';
import type { PlatformPackage } from '@/features/platform-packages';
import { buttonClassName } from '@/shared/ui/button';
import { MapPinIcon, PlusIcon } from '@/shared/ui/icons';
import type { BranchDraft } from '../types';
import { Field } from '@/shared/ui/form-fields';
import type { RegisterDictionary } from './register-gym-form';

const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match
  );

/**
 * Step 4: one or more branches. One branch is edited at a time; saved branches show as cards with
 * Edit and Remove (the last branch can't be removed). The selected package's branch limit is shown
 * and enforced here; nothing is removed or switched automatically.
 */
export function BranchesStep({
  branches,
  editingKey,
  branchErrors,
  pkg,
  t,
  onChange,
  onEdit,
  onSave,
  onCancel,
  onRemove,
  onAdd,
  onChangePackage,
  stepError,
}: {
  branches: BranchDraft[];
  editingKey: string | null;
  /** Resolved messages for the branch being edited. */
  branchErrors: Record<string, string>;
  pkg: PlatformPackage | undefined;
  t: RegisterDictionary;
  onChange: (key: string, patch: Partial<BranchDraft>) => void;
  onEdit: (key: string) => void;
  onSave: () => void;
  onCancel: () => void;
  onRemove: (key: string) => void;
  onAdd: () => void;
  onChangePackage: () => void;
  stepError?: string;
}) {
  const id = useId();
  const tb = t.branches;
  const count = branches.length;
  const max = pkg?.maxBranches;
  const over = pkg && max !== null && max !== undefined && count > max;
  const atLimit = pkg && max !== null && max !== undefined && count >= max;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start gap-3">
        <p
          id={`${id}-count`}
          aria-live="polite"
          className={`min-w-[16rem] flex-1 border px-4 py-2.5 text-sm ${over ? 'border-red-400/50 bg-red-400/10 text-red-100' : 'border-white/10 bg-[#111] text-white/75'}`}
        >
          {!pkg
            ? tb.noPackage
            : over
              ? fill(tb.overLimit, { count, max: max!, package: pkg.name })
              : max === null
                ? fill(tb.countUnlimited, { count, package: pkg.name })
                : fill(tb.countLimited, { count, max: max!, package: pkg.name })}
          {over && (
            <button
              type="button"
              onClick={onChangePackage}
              className="text-brand-400 ml-2 font-semibold hover:underline"
            >
              {tb.changePackage}
            </button>
          )}
        </p>
        <button
          type="button"
          onClick={onAdd}
          disabled={Boolean(atLimit)}
          aria-describedby={atLimit ? `${id}-count ${id}-limit` : undefined}
          className={buttonClassName({ variant: 'outline', size: 'md' })}
        >
          <PlusIcon className="size-4" />
          {tb.add}
        </button>
        {atLimit && !over && (
          <p id={`${id}-limit`} className="sr-only">
            {fill(tb.atLimit, { package: pkg.name, max: max! })}
          </p>
        )}
      </div>

      {stepError && (
        <p
          role="alert"
          className="border-l-4 border-red-400 bg-red-400/10 px-4 py-3 text-sm text-red-200"
        >
          {stepError}
        </p>
      )}

      <ol className="space-y-4">
        {branches.map((branch, index) => {
          const editing = branch.key === editingKey;
          const fieldId = (name: string) => `${id}-${branch.key}-${name}`;
          return (
            <li
              key={branch.key}
              className={`border bg-[#111] ${editing ? 'border-brand-400' : 'border-white/10'}`}
            >
              {editing ? (
                <fieldset className="relative p-4 sm:p-5">
                  <legend className="font-heading float-left w-full text-xl leading-9 font-medium text-white uppercase sm:pr-56">
                    {fill(tb.branchN, { n: index + 1 })}
                  </legend>
                  <div className="clear-both grid gap-4 pt-4 sm:grid-cols-2">
                    <Field
                      id={fieldId('name')}
                      label={tb.name}
                      value={branch.name}
                      onChange={(name) => onChange(branch.key, { name })}
                      error={branchErrors.name}
                      required
                      maxLength={80}
                    />
                    <Field
                      id={fieldId('city')}
                      label={tb.city}
                      value={branch.city}
                      onChange={(city) => onChange(branch.key, { city })}
                      error={branchErrors.city}
                      required
                      maxLength={80}
                      autoComplete="address-level2"
                    />
                    <Field
                      id={fieldId('area')}
                      label={tb.area}
                      value={branch.area}
                      onChange={(area) => onChange(branch.key, { area })}
                      optionalLabel={t.optional}
                      maxLength={80}
                      autoComplete="address-level3"
                    />
                    <Field
                      id={fieldId('phone')}
                      label={tb.phone}
                      value={branch.phone}
                      onChange={(phone) => onChange(branch.key, { phone })}
                      error={branchErrors.phone}
                      optionalLabel={t.optional}
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      maxLength={20}
                    />
                  </div>
                  {/* After the fields for keyboard order; shown beside the title from sm up. */}
                  <div className="mt-4 flex flex-wrap gap-2 sm:absolute sm:top-5 sm:right-5 sm:mt-0">
                    <button
                      type="button"
                      onClick={onSave}
                      className={buttonClassName({ variant: 'brandOutline', size: 'sm' })}
                    >
                      {tb.save}
                    </button>
                    {count > 1 && (
                      <button
                        type="button"
                        onClick={onCancel}
                        className={buttonClassName({ variant: 'ghost', size: 'sm' })}
                      >
                        {tb.cancel}
                      </button>
                    )}
                  </div>
                </fieldset>
              ) : (
                <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="text-xs font-bold tracking-[0.14em] text-white/45 uppercase">
                      {fill(tb.branchN, { n: index + 1 })}
                    </p>
                    <p className="mt-1 text-lg font-semibold text-white">{branch.name}</p>
                    <p className="mt-1 flex gap-2 text-sm text-white/65">
                      <MapPinIcon className="text-brand-400 mt-0.5 size-4 shrink-0" />
                      {[branch.area, branch.city].filter(Boolean).join(', ')}
                    </p>
                    {branch.phone && <p className="mt-1 text-sm text-white/55">{branch.phone}</p>}
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => onEdit(branch.key)}
                      className={buttonClassName({ variant: 'outline', size: 'sm' })}
                    >
                      {tb.edit}
                      <span className="sr-only">: {branch.name}</span>
                    </button>
                    {count > 1 && (
                      <button
                        type="button"
                        onClick={() => onRemove(branch.key)}
                        className={buttonClassName({ variant: 'ghost', size: 'sm' })}
                      >
                        {tb.remove}
                        <span className="sr-only">: {branch.name}</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
