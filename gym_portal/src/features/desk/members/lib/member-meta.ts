import type { DeskAccountStatus, DeskMemberGender } from '../types/desk-members.types';

export const ACCOUNT_STATUS_META: Record<DeskAccountStatus, { label: string; className: string }> =
  {
    ACTIVE: { label: 'Active account', className: 'text-brand-300' },
    PENDING_FIRST_LOGIN: { label: 'Pending first login', className: 'text-amber-200' },
    DEACTIVATED: { label: 'Deactivated', className: 'text-rose-300' },
  };

export const GENDER_LABELS: Record<DeskMemberGender, string> = {
  FEMALE: 'Female',
  MALE: 'Male',
  NOT_SPECIFIED: 'Not specified',
};
