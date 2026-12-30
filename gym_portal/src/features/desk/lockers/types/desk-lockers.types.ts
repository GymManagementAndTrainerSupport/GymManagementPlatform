import type { DeskMemberRecord } from '@/features/desk/members/types/desk-members.types';
import type { SharedMembershipStatus } from '@/shared/layout/portal/portal-status-pill';

export type DeskLockerStatus = 'AVAILABLE' | 'OCCUPIED' | 'RESERVED' | 'UNAVAILABLE';

export type DeskLockerFilter = 'ALL' | 'AVAILABLE' | 'OCCUPIED' | 'RESERVED';

export type DeskLockerSize = 'STANDARD' | 'LARGE';

export type DeskLockerRentalPeriod = 'MONTHLY' | 'QUARTERLY' | 'YEARLY';

export type DeskLockerPaymentMethod = 'CASH' | 'CHAPA';

export type DeskLockerPaymentStatus = 'PAID' | 'PENDING' | 'FAILED' | 'CANCELLED';

export type DeskLockerPaymentPurpose = 'NEW_ASSIGNMENT' | 'RENEWAL' | 'LOCKER_CHANGE_UPGRADE';

export type DeskLockerRentalPlan = {
  id: string;
  name: string;
  period: DeskLockerRentalPeriod;
  durationMonths: number;
  priceStandard: number;
  priceLarge: number;
  currency: 'ETB';
};

export type DeskLockerPaymentRecord = {
  id: string;
  gymId: string;
  branchId: string;
  lockerId: string;
  lockerNumber: string;
  assignmentId: string | null;
  memberId: string;
  memberName: string;
  memberCode: string;
  purpose: DeskLockerPaymentPurpose;
  planId: string;
  planName: string;
  durationMonths: number;
  amount: number;
  currency: 'ETB';
  paymentMethod: DeskLockerPaymentMethod;
  paymentStatus: DeskLockerPaymentStatus;
  reference: string;
  receiptNumber: string | null;
  recordedBy: string;
  failureReason: string | null;
  createdAt: string;
  paidAt: string | null;
};

export type DeskLockerAssignmentRecord = {
  id: string;
  gymId: string;
  branchId: string;
  branchName: string;
  lockerId: string;
  lockerNumber: string;
  memberId: string;
  memberName: string;
  memberCode: string;
  memberPhone: string;
  memberAvatarUrl: string | null;
  memberGymMembershipStatus: SharedMembershipStatus;
  memberGymMembershipExpiresAt: string | null;
  planId: string;
  planName: string;
  lockerSize: DeskLockerSize;
  rentalPrice: number;
  currency: 'ETB';
  startDate: string;
  expiresAt: string;
  status: 'ACTIVE' | 'RELEASED' | 'MOVED' | 'CANCELLED';
  paymentStatus: DeskLockerPaymentStatus;
  latestPaymentId: string;
  releasedAt: string | null;
  releaseReason: string | null;
  movedToLockerId: string | null;
  movedToLockerNumber: string | null;
  createdAt: string;
  updatedAt: string;
};

export type DeskLockerReservationRecord = {
  id: string;
  gymId: string;
  branchId: string;
  lockerId: string;
  lockerNumber: string;
  memberId: string;
  memberName: string;
  memberCode: string;
  memberPhone: string;
  memberAvatarUrl: string | null;
  memberGymMembershipStatus: SharedMembershipStatus;
  memberGymMembershipExpiresAt: string | null;
  planId: string;
  planName: string;
  lockerSize: DeskLockerSize;
  amount: number;
  currency: 'ETB';
  startDate: string;
  expiresAt: string;
  reservedAt: string;
  reservedUntil: string;
  paymentId: string;
  paymentStatus: DeskLockerPaymentStatus;
  paymentMethod: DeskLockerPaymentMethod;
  reference: string;
};

export type DeskLockerRecord = {
  id: string;
  gymId: string;
  branchId: string;
  branchName: string;
  lockerNumber: string;
  section: string;
  size: DeskLockerSize;
  status: DeskLockerStatus;
  maintenanceNote: string | null;
  currentAssignment: DeskLockerAssignmentRecord | null;
  currentReservation: DeskLockerReservationRecord | null;
  updatedAt: string;
};

export type DeskLockersPageData = {
  generatedAt: string;
  todayDate: string;
  gym: {
    id: string;
    name: string;
  };
  branch: {
    id: string;
    name: string;
  };
  rentalPlans: DeskLockerRentalPlan[];
  members: DeskMemberRecord[];
  lockers: DeskLockerRecord[];
  assignmentHistory: DeskLockerAssignmentRecord[];
  paymentHistory: DeskLockerPaymentRecord[];
  source: 'mock' | 'api';
};

export type AddDeskLockerInput = {
  lockerNumber: string;
  section: string;
  size: DeskLockerSize;
};

export type UpdateDeskLockerInput = {
  lockerId: string;
  lockerNumber: string;
  section: string;
  size: DeskLockerSize;
  status: 'AVAILABLE' | 'UNAVAILABLE';
  maintenanceNote?: string;
};

export type AssignDeskLockerInput = {
  lockerId: string;
  memberId: string;
  planId: string;
  paymentMethod: DeskLockerPaymentMethod;
  chapaOutcome?: 'PAID' | 'PENDING' | 'FAILED';
  receptionistPassword?: string;
  idempotencyKey?: string;
};

export type CompleteReservedLockerInput = {
  lockerId: string;
  action: 'CONFIRM_PAID' | 'FAIL_OR_CANCEL' | 'RELEASE_EXPIRED';
  paymentMethod?: DeskLockerPaymentMethod;
  receptionistPassword?: string;
};

export type ChangeDeskLockerInput = {
  fromLockerId: string;
  toLockerId: string;
  paymentMethod?: DeskLockerPaymentMethod;
  chapaOutcome?: 'PAID' | 'FAILED';
  receptionistPassword?: string;
};

export type RenewDeskLockerInput = {
  lockerId: string;
  planId: string;
  paymentMethod: DeskLockerPaymentMethod;
  chapaOutcome?: 'PAID' | 'FAILED';
  receptionistPassword?: string;
  idempotencyKey?: string;
};

export type ReleaseDeskLockerInput = {
  lockerId: string;
  earlyReleaseReason?: string;
};

export type DeskLockerActionResult =
  | {
      ok: true;
      locker: DeskLockerRecord;
      lockers: DeskLockerRecord[];
      assignmentHistory: DeskLockerAssignmentRecord[];
      paymentHistory: DeskLockerPaymentRecord[];
      payment?: DeskLockerPaymentRecord | null;
      message: string;
    }
  | {
      ok: false;
      message: string;
    };
