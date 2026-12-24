// Gym registration (FR-GYM-01, FR-GYM-02, FR-PKG-03).
//
// The backend has no registration API yet. These types are the contract the page is built
// against (documented in api/registration-api.ts); they are an expectation, not an existing DTO.

export type BranchDraft = {
  /** Client-side key only; not sent. */
  key: string;
  name: string;
  city: string;
  area: string;
  phone: string;
};

/** Everything the visitor enters, kept in one parent state across the steps. */
export type RegistrationForm = {
  gym: {
    name: string;
    code: string;
    codeEdited: boolean;
    contactEmail: string;
    contactPhone: string;
  };
  owner: {
    fullName: string;
    email: string;
    phone: string;
    password: string;
    confirmPassword: string;
  };
  packageId: string | null;
  branches: BranchDraft[];
};

/** Request body of `POST /public/gym-registrations` (never logged: contains the password). */
export type RegistrationRequest = {
  gym: { name: string; code: string; contactEmail: string | null; contactPhone: string | null };
  owner: { fullName: string; email: string; phone: string; password: string };
  packageId: string;
  branches: {
    name: string;
    city: string;
    area: string | null;
    phone: string | null;
  }[];
};

/**
 * Successful registration. The gym is NOT active yet: an Admin must approve it, then the Owner
 * pays for the package (Chapa) before the subscription starts (SRS onboarding workflow).
 */
export type RegistrationResponse = {
  registrationId: string;
  status: 'pending_approval' | 'approved_awaiting_payment';
  /** Where the Owner continues, when the backend provides it (e.g. sign in, pay). */
  nextStep: { label: string; url: string } | null;
};

/** Reasons the backend may reject a registration, mapped to the step that can fix them. */
export type RegistrationErrorCode =
  | 'GYM_CODE_TAKEN'
  | 'EMAIL_TAKEN'
  | 'PHONE_TAKEN'
  | 'BRANCH_LIMIT_EXCEEDED'
  | 'PACKAGE_UNAVAILABLE'
  | 'VALIDATION'
  | 'NETWORK'
  | 'UNKNOWN';

export type SubmitResult =
  | { ok: true; response: RegistrationResponse }
  | { ok: false; code: RegistrationErrorCode; fieldErrors?: Record<string, string> };

export type CodeAvailability = 'available' | 'taken' | 'invalid' | 'unknown';
