import { isMockDataEnabled } from '@/shared/lib/mock-data';
import { canVoidPayment, validateVoidReason } from '../lib/manager-payments-rules';
import {
  createMockManagerPaymentsData,
  recordMockPaymentVoid,
} from '../mocks/manager-payments.mock';
import type { ManagerPaymentsData, VoidPaymentResult } from '../types/manager-payments.types';

// Manager Payments data-access layer.
// Replace the mock branches below with authenticated gym-scoped backend calls
// once live payment oversight and voiding endpoints are available.

export class ManagerPaymentsUnavailableError extends Error {
  constructor(message = 'Manager payments view is not connected to a live backend API yet.') {
    super(message);
    this.name = 'ManagerPaymentsUnavailableError';
  }
}

export async function getManagerPaymentsData(context: {
  gymId?: string;
  gymName?: string;
  referenceDate?: Date;
}): Promise<ManagerPaymentsData> {
  if (!isMockDataEnabled()) {
    throw new ManagerPaymentsUnavailableError();
  }

  return createMockManagerPaymentsData({
    gymId: context.gymId,
    gymName: context.gymName,
    referenceDate: context.referenceDate ?? new Date(),
  });
}

export async function voidManagerPayment(
  context: {
    gymId?: string;
    gymName?: string;
    actorName?: string;
    referenceDate?: Date;
  },
  paymentId: string,
  reason: string
): Promise<VoidPaymentResult> {
  if (!isMockDataEnabled()) {
    throw new ManagerPaymentsUnavailableError(
      'Voiding payments is not connected to a live backend API yet.'
    );
  }

  const fieldError = validateVoidReason(reason);
  if (fieldError) {
    return { ok: false, message: fieldError, fieldError };
  }

  const now = context.referenceDate ?? new Date();
  const data = createMockManagerPaymentsData({
    gymId: context.gymId,
    gymName: context.gymName,
    referenceDate: now,
  });

  const existing = data.payments.find(
    (payment) => payment.id === paymentId && payment.gymId === data.gym.id
  );
  if (!existing) {
    return { ok: false, message: 'Payment record not found in your authorized gym scope.' };
  }

  if (!canVoidPayment(existing.status)) {
    const message =
      existing.status === 'VOIDED'
        ? 'This payment has already been voided and cannot be voided again.'
        : 'Only successful payments are eligible to be voided.';
    return { ok: false, message };
  }

  recordMockPaymentVoid(data.gym.id, existing.id, {
    voidedAt: now.toISOString(),
    reason: reason.trim(),
    voidedByName: context.actorName?.trim() || 'Manager',
  });

  const updatedData = createMockManagerPaymentsData({
    gymId: context.gymId,
    gymName: context.gymName,
    referenceDate: now,
  });
  const updatedPayment = updatedData.payments.find((payment) => payment.id === existing.id);
  if (!updatedPayment) {
    return { ok: false, message: 'Unable to reload payment record after voiding.' };
  }

  return {
    ok: true,
    payment: updatedPayment,
    summary: updatedData.summary,
    source: 'mock',
  };
}
