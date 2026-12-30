import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { changePassword, login } from '@/features/auth/api/auth-api';
import { validateAvatarUrl, validateDeskPersonalInfo } from '../lib/desk-profile-rules';
import { resetMockDeskProfileStoreForTests } from '../mocks/desk-profile.mock';
import {
  DeskProfileUnavailableError,
  getDeskProfileData,
  updateDeskPersonalInfo,
  updateDeskProfileImage,
} from '../services/desk-profile.service';

const ctx = {
  receptionistId: 'demo-user-receptionist',
  gymId: 'mock-gym-a',
  gymName: 'Sample Gym A',
  sessionFullName: 'Hana Receptionist',
};

const otherCtx = {
  receptionistId: 'demo-user-other-desk',
  gymId: 'mock-gym-a',
  gymName: 'Sample Gym A',
  sessionFullName: 'Selam Desk',
};

const fixedNow = new Date('2026-12-30T11:30:00Z');

describe('receptionist profile rules and service', () => {
  beforeEach(() => {
    vi.stubEnv('USE_MOCK_DATA', 'true');
    resetMockDeskProfileStoreForTests();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('validates receptionist personal fields and avatar URLs via shared profile rules', () => {
    const bad = validateDeskPersonalInfo({
      fullName: 'H',
      email: 'not-an-email',
      phone: '123',
    });
    expect(bad.fullName).toBeTruthy();
    expect(bad.email).toBeTruthy();
    expect(bad.phone).toBeTruthy();

    const good = validateDeskPersonalInfo({
      fullName: 'Hana Tesfaye',
      email: 'hana.desk@example.com',
      phone: '0911000204',
    });
    expect(Object.keys(good)).toHaveLength(0);

    expect(Object.keys(validateAvatarUrl('/images/mock/desk.jpg'))).toHaveLength(0);
    expect(validateAvatarUrl('ftp://invalid.example.com/a.png').avatarUrl).toBeTruthy();
  });

  it('persists personal & photo updates while keeping gym, branch, and role read-only and isolated', async () => {
    const initial = await getDeskProfileData(ctx, fixedNow);
    expect(initial.source).toBe('mock');
    expect(initial.profile.gymName).toBe('Sample Gym A');
    expect(initial.profile.branchName).toBe('Bole Main Branch');
    expect(initial.profile.roleLabel).toBe('Receptionist');

    const personalRes = await updateDeskPersonalInfo(
      ctx,
      {
        fullName: 'Hana Alemayehu',
        email: 'hana.updated@example.com',
        phone: '+251911000204',
      },
      fixedNow
    );
    expect(personalRes.ok).toBe(true);
    if (personalRes.ok) {
      expect(personalRes.profile.personal.fullName).toBe('Hana Alemayehu');
      expect(personalRes.profile.gymName).toBe('Sample Gym A');
      expect(personalRes.profile.branchName).toBe('Bole Main Branch');
      expect(personalRes.profile.roleLabel).toBe('Receptionist');
    }

    const imageRes = await updateDeskProfileImage(
      ctx,
      'https://example.com/hana-desk.jpg',
      fixedNow
    );
    expect(imageRes.ok).toBe(true);
    if (imageRes.ok) {
      expect(imageRes.profile.avatarUrl).toBe('https://example.com/hana-desk.jpg');
    }

    const other = await getDeskProfileData(otherCtx, fixedNow);
    expect(other.profile.personal.fullName).toBe('Selam Desk');
    expect(other.profile.avatarUrl).toBeNull();
  });

  it('rejects mock access when mock mode is disabled and supports receptionist password updates', async () => {
    vi.stubEnv('USE_MOCK_DATA', 'false');
    await expect(getDeskProfileData(ctx, fixedNow)).rejects.toBeInstanceOf(
      DeskProfileUnavailableError
    );
    vi.stubEnv('USE_MOCK_DATA', 'true');

    const loginRes = await login('receptionist@gmail.com', '12345678');
    expect(loginRes.ok).toBe(true);
    if (!loginRes.ok) return;

    const changed = await changePassword(loginRes.response.accessToken, '12345678', 'DeskPass1');
    expect(changed.ok).toBe(true);
  });
});
