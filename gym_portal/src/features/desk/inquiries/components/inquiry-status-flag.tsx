'use client';

import { DESK_INQUIRY_STATUS_META } from '../lib/desk-inquiries-rules';
import type { DeskInquiryStatus } from '../types/desk-inquiries.types';

/**
 * Unboxed status text indicator consistent with Receptionist Portal tables.
 */
export function InquiryStatusFlag({ status }: { status: DeskInquiryStatus }) {
  const meta = DESK_INQUIRY_STATUS_META[status];
  return (
    <span className={`inline-flex items-center gap-2 text-sm whitespace-nowrap ${meta.textClass}`}>
      <span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${meta.dotClass}`} />
      <span>{meta.label}</span>
    </span>
  );
}
