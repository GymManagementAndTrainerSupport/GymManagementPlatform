import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { changePassword, login } from '@/features/auth/api/auth-api';
import {
  formatMemberBirthDate,
  validateAvatarUrl,
  validateMemberFitnessProfile,
  validateMemberPersonalInfo,
} from '../lib/member-profile-rules';
import { resetMockMemberProfileStoreForTests } from '../mocks/member-profile.mock';
import {
  getMemberProfileData,
  MemberProfileUnavailableError,
  updateMemberFitnessProfile,
  updateMemberPersonalInfo,
  updateMemberProfileImage,
} from '../services/member-profile.service';

const ctx = {
  memberId: 'demo-user-member',
  gymId: 'mock-gym-a',
  gymName: 'Sample Gym A',
  sessionFullName: 'Mekdes Member',
};

const otherMemberCtx = {
  memberId: 'demo-user-other-member',
  gymId: 'mock-gym-a',
  gymName: 'Sample Gym A',
  sessionFullName: 'Other Member',
};

const fixedNow = new Date('2026-12-27T12:00:00Z');

describe('member profile validation rules', () => {
  it('validates member personal fields, birth date, fitness profile, and photo URLs', () => {
    const badPersonal = validateMemberPersonalInfo(
      {
        fullName: 'M',
        email: 'bad-email',
        phone: '123',
        dateOfBirth: '2022-01-01',
        gender: 'FEMALE',
        address: 'Bole',
      },
      fixedNow
    );
    expect(badPersonal.fullName).toBeTruthy();
    expect(badPersonal.email).toBeTruthy();
    expect(badPersonal.phone).toBeTruthy();
    expect(badPersonal.dateOfBirth).toBeTruthy();

    const goodPersonal = validateMemberPersonalInfo(
      {
        fullName: 'Mekdes Alemu',
        email: 'mekdes@example.com',
        phone: '+251 911 000 206',
        dateOfBirth: '1998-05-14',
        gender: 'FEMALE',
        address: 'Bole Sub-City, Addis Ababa',
      },
      fixedNow
    );
    expect(Object.keys(goodPersonal)).toHaveLength(0);
    expect(formatMemberBirthDate('1998-05-14')).toBe('May 14, 1998');

    const badFitness = validateMemberFitnessProfile({
      fitnessGoal: 'Build endurance',
      experienceLevel: 'INTERMEDIATE',
      availableDaysPerWeek: '9',
      foodPreferences: ['High protein'],
      healthAndInjuryNotes: 'a'.repeat(450),
    });
    expect(badFitness.availableDaysPerWeek).toBeTruthy();
    expect(badFitness.healthAndInjuryNotes).toBeTruthy();

    expect(Object.keys(validateAvatarUrl('/images/mock/member.jpg'))).toHaveLength(0);
    expect(validateAvatarUrl('ftp://invalid.example.com/a.png').avatarUrl).toBeTruthy();
  });
});

describe('member profile service (mock data)', () => {
  beforeEach(() => {
    vi.stubEnv('USE_MOCK_DATA', 'true');
    resetMockMemberProfileStoreForTests();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('loads and persists personal, fitness, and image edits scoped per member while keeping trainer constraints read-only', async () => {
    const initial = await getMemberProfileData(ctx, fixedNow);
    expect(initial.source).toBe('mock');
    expect(initial.profile.personal.fullName).toBe('Mekdes Member');
    expect(initial.profile.fitness.trainerConstraints).toBe(
      'Max 35 min lower-body volume per session'
    );

    const personalRes = await updateMemberPersonalInfo(
      ctx,
      {
        fullName: 'Mekdes Alemu',
        email: 'mekdes@example.com',
        phone: '0911000206',
        dateOfBirth: '1998-05-14',
        gender: 'FEMALE',
        address: 'Kazanchis, Addis Ababa',
      },
      fixedNow
    );
    expect(personalRes.ok).toBe(true);
    if (personalRes.ok) {
      expect(personalRes.profile.personal.address).toBe('Kazanchis, Addis Ababa');
    }

    const fitnessRes = await updateMemberFitnessProfile(
      ctx,
      {
        fitnessGoal: 'Lean strength & conditioning',
        experienceLevel: 'ADVANCED',
        availableDaysPerWeek: '5',
        foodPreferences: ['High protein', 'high protein', 'Dairy-free'],
        healthAndInjuryNotes: 'Left knee comfortable below 70 deg flexion',
      },
      fixedNow
    );
    expect(fitnessRes.ok).toBe(true);
    if (fitnessRes.ok) {
      expect(fitnessRes.profile.fitness.foodPreferences).toEqual(['High protein', 'Dairy-free']);
      expect(fitnessRes.profile.fitness.availableDaysPerWeek).toBe(5);
      // Trainer-authored constraints remain preserved for the member
      expect(fitnessRes.profile.fitness.trainerConstraints).toBe(
        'Max 35 min lower-body volume per session'
      );
    }

    const imageRes = await updateMemberProfileImage(
      ctx,
      'https://example.com/mekdes.jpg',
      fixedNow
    );
    expect(imageRes.ok).toBe(true);
    if (imageRes.ok) {
      expect(imageRes.profile.avatarUrl).toBe('https://example.com/mekdes.jpg');
    }

    // Other member stays cleanly isolated
    const other = await getMemberProfileData(otherMemberCtx, fixedNow);
    expect(other.profile.personal.fullName).toBe('Other Member');
    expect(other.profile.avatarUrl).toBeNull();
  });

  it('rejects mock access cleanly when mock mode is disabled', async () => {
    vi.stubEnv('USE_MOCK_DATA', 'false');
    await expect(getMemberProfileData(ctx, fixedNow)).rejects.toBeInstanceOf(
      MemberProfileUnavailableError
    );
    vi.unstubAllEnvs();
  });

  it('supports member password updates cleanly via auth-api', async () => {
    const loginRes = await login('member@gmail.com', '12345678');
    expect(loginRes.ok).toBe(true);
    if (!loginRes.ok) return;

    const changed = await changePassword(loginRes.response.accessToken, '12345678', 'MemberPass1');
    expect(changed.ok).toBe(true);
    if (!changed.ok) return;

    const weak = await changePassword(changed.tokens.accessToken, 'MemberPass1', '12345678');
    expect(weak.ok).toBe(false);

    const changedAgain = await changePassword(
      changed.tokens.accessToken,
      'MemberPass1',
      'MemberPass2'
    );
    expect(changedAgain.ok).toBe(true);
  });
});
