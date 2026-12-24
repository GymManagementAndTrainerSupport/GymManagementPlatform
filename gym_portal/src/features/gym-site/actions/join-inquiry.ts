'use server';

import { getGymSite, sendJoinInquiry } from '../api/gym-site-api';

export type InquiryField = 'fullName' | 'phone' | 'email' | 'branch' | 'message';
/** What the visitor typed, sent back with errors so the form keeps it (React resets forms after an action). */
export type InquiryValues = {
  fullName: string;
  phone: string;
  email: string;
  branchId: string;
  message: string;
};
export type InquiryState =
  | { status: 'idle' }
  | { status: 'invalid'; errors: InquiryField[]; values: InquiryValues }
  | { status: 'error'; values: InquiryValues }
  | { status: 'sent' };

const PHONE = /^\+?[0-9][0-9\s-]{6,18}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const text = (data: FormData, name: string) => String(data.get(name) ?? '').trim();

/**
 * Join inquiry from a gym's website (FR-GYM-09). The gym is the one the page was rendered for;
 * the branch is checked against that gym's own branches before anything is sent.
 */
export async function submitJoinInquiry(
  subdomain: string,
  _previous: InquiryState,
  data: FormData
): Promise<InquiryState> {
  // Bots fill in every field, people never see this one.
  if (text(data, 'website')) return { status: 'sent' };

  const fullName = text(data, 'fullName');
  const phone = text(data, 'phone');
  const email = text(data, 'email');
  const branchId = text(data, 'branchId');
  const message = text(data, 'message');
  const values = { fullName, phone, email, branchId, message };

  const site = await getGymSite(subdomain);
  if (!site) return { status: 'error', values };

  const errors: InquiryField[] = [];
  if (fullName.length < 2 || fullName.length > 100) errors.push('fullName');
  if (!PHONE.test(phone)) errors.push('phone');
  if (email && (!EMAIL.test(email) || email.length > 254)) errors.push('email');
  if (branchId && !site.branches.some((branch) => branch.id === branchId)) errors.push('branch');
  if (message.length > 1000) errors.push('message');
  if (errors.length > 0) return { status: 'invalid', errors, values };

  try {
    await sendJoinInquiry(subdomain, {
      fullName,
      phone,
      email: email || null,
      branchId: branchId || null,
      message: message || null,
    });
    return { status: 'sent' };
  } catch (error) {
    console.error('Join inquiry failed', error);
    return { status: 'error', values };
  }
}
