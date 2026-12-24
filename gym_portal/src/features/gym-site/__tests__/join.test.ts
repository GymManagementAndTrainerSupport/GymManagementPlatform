import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/shared/lib/api-client';
import {
  mockCatalog,
  mockCompleteCheckout,
  mockQuote,
  mockStartJoin,
  mockStatus,
} from '../join/api/mock/mock-join';
import {
  dateOfBirthOk,
  emptyDetails,
  priceAt,
  priceRange,
  toMemberDetails,
  validateDetails,
  type DetailsDraft,
} from '../join/lib/validation';
import type { JoinPlan } from '../join/types';

const valid: DetailsDraft = {
  fullName: 'Sample Member',
  email: 'sample@member.example',
  phone: '+251 911 234 567',
  gender: 'female',
  dateOfBirth: '1995-04-12',
  password: 'sample-pass-1',
  confirmPassword: 'sample-pass-1',
};

describe('member details', () => {
  it('accepts complete details and normalizes what is sent', () => {
    expect(validateDetails(valid)).toEqual({});
    const sent = toMemberDetails({ ...valid, fullName: '  Sample Member ' });
    expect(sent).toEqual({
      fullName: 'Sample Member',
      email: 'sample@member.example',
      phone: '0911234567',
      gender: 'female',
      dateOfBirth: '1995-04-12',
      password: 'sample-pass-1',
    });
    expect(sent).not.toHaveProperty('confirmPassword');
  });

  it('flags every missing field', () => {
    expect(Object.keys(validateDetails(emptyDetails)).sort()).toEqual(
      ['confirmPassword', 'dateOfBirth', 'email', 'fullName', 'gender', 'password', 'phone'].sort()
    );
  });

  it('requires matching passwords', () => {
    expect(validateDetails({ ...valid, confirmPassword: 'sample-pass-2' })).toEqual({
      confirmPassword: 'confirmPassword',
    });
  });

  it('accepts only real dates of birth in the past', () => {
    const today = new Date('2026-12-07T10:00:00');
    expect(dateOfBirthOk('2000-02-29', today)).toBe(true);
    expect(dateOfBirthOk('2001-02-29', today)).toBe(false);
    expect(dateOfBirthOk('2026-12-07', today)).toBe(false);
    expect(dateOfBirthOk('1900-01-01', today)).toBe(false);
    expect(dateOfBirthOk('07/12/1990', today)).toBe(false);
  });
});

describe('plan prices', () => {
  const base: Omit<JoinPlan, 'pricing' | 'requiresBranch' | 'coverage'> = {
    id: 'p',
    name: 'Plan',
    description: null,
    period: 'month',
    currency: 'ETB',
    branchIds: ['a', 'b'],
    benefits: [],
  };

  it('uses one price wherever a single-price plan is sold', () => {
    const plan: JoinPlan = {
      ...base,
      coverage: 'all_branches',
      requiresBranch: false,
      pricing: { kind: 'single', price: 900 },
    };
    expect(priceAt(plan, null)).toBe(900);
    expect(priceRange(plan)).toEqual({ min: 900, max: 900 });
  });

  it('prices per branch and refuses branches where the plan is not sold', () => {
    const plan: JoinPlan = {
      ...base,
      coverage: 'single_branch',
      requiresBranch: true,
      pricing: {
        kind: 'per_branch',
        prices: [
          { branchId: 'a', price: 1200 },
          { branchId: 'b', price: 1500 },
        ],
      },
    };
    expect(priceAt(plan, 'b')).toBe(1500);
    expect(priceAt(plan, 'c')).toBeNull();
    expect(priceAt(plan, null)).toBeNull();
    expect(priceRange(plan)).toEqual({ min: 1200, max: 1500 });
  });
});

describe('sample join flow (development data)', () => {
  afterEach(() => vi.restoreAllMocks());

  const member = (email: string, phone = '0922000000') => ({
    ...toMemberDetails(valid),
    email,
    phone,
  });

  async function start(gym: string, email: string, key: string) {
    const catalog = await mockCatalog(gym);
    const plan = catalog.plans[0];
    const branchId = plan.requiresBranch ? plan.branchIds[0] : null;
    const quote = await mockQuote(gym, plan.id, branchId);
    return mockStartJoin(
      gym,
      { quoteId: quote.quoteId, planId: plan.id, branchId, member: member(email) },
      key
    );
  }

  it('activates only after the paid checkout is verified, with a backend-style member code', async () => {
    const started = await start('sample-gym-a', 'new@member.example', crypto.randomUUID());
    expect((await mockStatus('sample-gym-a', started.reference)).state).toBe('pending');

    await mockCompleteCheckout('sample-gym-a', started.reference, 'paid');
    // Returning from checkout is not enough: still pending until verified.
    expect((await mockStatus('sample-gym-a', started.reference)).state).toBe('pending');

    const later = Date.now() + 10_000;
    vi.spyOn(Date, 'now').mockReturnValue(later);
    const status = await mockStatus('sample-gym-a', started.reference);
    expect(status.state).toBe('active');
    expect(status.confirmation?.member.memberCode).toMatch(/^[A-Z]{3}-\d{4}$/);
  });

  it("keeps registrations to their gym's website", async () => {
    const started = await start('sample-gym-a', 'other@member.example', crypto.randomUUID());
    await expect(mockStatus('sample-gym-b', started.reference)).rejects.toMatchObject({
      status: 404,
    });
  });

  it('replays a repeated submission instead of creating a second one', async () => {
    const key = crypto.randomUUID();
    const first = await start('sample-gym-a', 'again@member.example', key);
    const second = await start('sample-gym-a', 'again@member.example', key);
    expect(second.reference).toBe(first.reference);
  });

  it('refuses existing accounts and failed payments stay retryable', async () => {
    await expect(
      start('sample-gym-a', 'taken@member.example', crypto.randomUUID())
    ).rejects.toBeInstanceOf(ApiError);

    const started = await start('sample-gym-a', 'retry@member.example', crypto.randomUUID());
    await mockCompleteCheckout('sample-gym-a', started.reference, 'failed');
    const status = await mockStatus('sample-gym-a', started.reference);
    expect(status).toMatchObject({ state: 'failed', canRetry: true, confirmation: null });
  });
});
