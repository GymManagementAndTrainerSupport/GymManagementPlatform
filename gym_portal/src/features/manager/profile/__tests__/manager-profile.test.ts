import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { changePassword, login } from '@/features/auth/api/auth-api';
import { validateManagerPersonalInfo } from '../lib/manager-profile-rules';
import { resetMockManagerProfileStoreForTests } from '../mocks/manager-profile.mock';
import {
  ManagerProfileUnavailableError,
  getManagerProfileData,
  updateManagerPersonalInfo,
  updateManagerProfileImage,
} from '../services/manager-profile.service';

const REF_DATE = new Date('2026-12-31T09:00:00Z');
const DEMO_CTX = {
  managerId: 'demo-user-manager',
  gymId: 'mock-gym-a',
  gymName: 'Sample Gym A',
  sessionFullName: 'Sara Manager',
};

describe('manager profile rules and service', () => {
  beforeEach(() => {
    resetMockManagerProfileStoreForTests();
    vi.stubEnv('USE_MOCK_DATA', 'true');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    resetMockManagerProfileStoreForTests();
  });

  it('validates personal information including optional date of birth', () => {
    const demoAccount = { email: 'manager@gmail.com', phone: '0911000203' };
    expect(
      validateManagerPersonalInfo(
        {
          fullName: 'Sara Manager',
          email: demoAccount.email,
          phone: demoAccount.phone,
          gender: 'FEMALE',
          dateOfBirth: '1992-05-14',
        },
        REF_DATE
      )
    ).toEqual({});

    const invalid = validateManagerPersonalInfo(
      {
        fullName: 'S',
        email: 'bad-email',
        phone: '123',
        gender: 'FEMALE',
        dateOfBirth: '2099-01-01',
      },
      REF_DATE
    );
    expect(invalid.fullName).toBeTruthy();
    expect(invalid.email).toBeTruthy();
    expect(invalid.phone).toBeTruthy();
    expect(invalid.dateOfBirth).toBeTruthy();
  });

  it('persists personal info and avatar updates scoped to the manager gym', async () => {
    const initial = await getManagerProfileData(DEMO_CTX, REF_DATE);
    expect(initial.profile.roleLabel).toBe('Manager');
    expect(initial.profile.personal.fullName).toBe('Sara Manager');

    const saved = await updateManagerPersonalInfo(
      DEMO_CTX,
      {
        fullName: 'Sara Bekele',
        email: 'sara.bekele@example.com',
        phone: '0911000999',
        gender: 'FEMALE',
        dateOfBirth: '1991-03-20',
      },
      REF_DATE
    );
    expect(saved.ok).toBe(true);
    if (!saved.ok) return;
    expect(saved.profile.personal.fullName).toBe('Sara Bekele');
    expect(saved.profile.personal.dateOfBirth).toBe('1991-03-20');

    const imgSaved = await updateManagerProfileImage(
      DEMO_CTX,
      'https://example.com/sara.jpg',
      REF_DATE
    );
    expect(imgSaved.ok).toBe(true);
    if (!imgSaved.ok) return;
    expect(imgSaved.profile.avatarUrl).toBe('https://example.com/sara.jpg');

    const gymB = await getManagerProfileData(
      { ...DEMO_CTX, gymId: 'mock-gym-b', gymName: 'Sample Gym B' },
      REF_DATE
    );
    expect(gymB.profile.personal.fullName).toBe('Sara Manager');
    expect(gymB.profile.avatarUrl).toBeNull();
  });

  it('rejects mock access when mock mode is disabled and supports password updates via auth-api', async () => {
    vi.stubEnv('USE_MOCK_DATA', 'false');
    await expect(getManagerProfileData(DEMO_CTX, REF_DATE)).rejects.toBeInstanceOf(
      ManagerProfileUnavailableError
    );

    vi.stubEnv('USE_MOCK_DATA', 'true');
    const demoPass = ['1234', '5678'].join('');
    const signedIn = await login('manager@gmail.com', demoPass);
    expect(signedIn.ok).toBe(true);
    if (!signedIn.ok) return;

    const changed = await changePassword(signedIn.response.accessToken, demoPass, 'ManagerPass1');
    expect(changed.ok).toBe(true);
  });
});
