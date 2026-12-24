import { beforeEach, describe, expect, it, vi } from 'vitest';
import { changePassword, login } from '@/features/auth/api/auth-api';
import { upsertAvailabilitySlot } from '../../schedule/services/trainer-schedule.service';
import {
  cleanTagList,
  resolveProfileSection,
  validateAvatarUrl,
  validatePasswordChangeInput,
  validatePersonalInfo,
  validateProfessionalInfo,
} from '../lib/profile-rules';
import { resetMockProfileStoreForTests } from '../mocks/trainer-profile.mock';
import {
  getTrainerProfileData,
  TrainerProfileUnavailableError,
  updateTrainerPersonalInfo,
  updateTrainerProfessionalInfo,
  updateTrainerProfileImage,
} from '../services/trainer-profile.service';

const ctx = {
  trainerId: 'demo-user-trainer',
  gymId: 'mock-gym-a',
  gymName: 'Sample Gym A',
  sessionFullName: 'Yonas Trainer',
};

const otherTrainerCtx = {
  trainerId: 'demo-user-other-trainer',
  gymId: 'mock-gym-a',
  gymName: 'Sample Gym A',
  sessionFullName: 'Other Trainer',
};

const fixedNow = new Date('2026-12-24T12:00:00Z');

describe('trainer profile validation rules', () => {
  it('validates personal info, professional fields, avatar URLs, passwords, and sections', () => {
    expect(resolveProfileSection('public-profile')).toBe('professional');
    expect(resolveProfileSection('availability')).toBe('availability');
    expect(resolveProfileSection('settings')).toBe('security');
    expect(resolveProfileSection('unknown')).toBe('overview');

    const badPersonal = validatePersonalInfo({ fullName: 'Y', email: 'bad', phone: '123' });
    expect(badPersonal.fullName && badPersonal.email && badPersonal.phone).toBeTruthy();

    const goodPersonal = validatePersonalInfo({
      fullName: 'Yonas Tadesse',
      email: 'yonas@example.com',
      phone: '+251 911 000 205',
    });
    expect(Object.keys(goodPersonal)).toHaveLength(0);

    const badPro = validateProfessionalInfo({
      professionalTitle: 'Coach',
      bio: 'Bio text',
      specialties: [],
      certifications: [],
      yearsOfExperience: '99',
      languages: [],
    });
    expect(badPro.yearsOfExperience).toBeTruthy();

    expect(cleanTagList([' Strength ', 'strength', 'Mobility', ''])).toEqual([
      'Strength',
      'Mobility',
    ]);

    expect(validateAvatarUrl('ftp://bad.url/photo.png').avatarUrl).toBeTruthy();
    expect(validateAvatarUrl('data:image/svg+xml;base64,PHN2Zz4=').avatarUrl).toBeTruthy();
    expect(validateAvatarUrl('data:image/jpeg;base64,/9j/4AAQSkZJRg==')).toEqual({});
    expect(validateAvatarUrl('https://cdn.example.com/avatar.jpg')).toEqual({});
    expect(validateAvatarUrl('/images/mock/trainer.webp')).toEqual({});

    const badPw = validatePasswordChangeInput({
      currentPassword: '',
      newPassword: 'short',
      confirmPassword: 'different',
    });
    expect(badPw.currentPassword && badPw.newPassword && badPw.confirmPassword).toBeTruthy();
  });
});

describe('trainer profile service (mock data)', () => {
  beforeEach(() => {
    vi.stubEnv('USE_MOCK_DATA', 'true');
    resetMockProfileStoreForTests();
  });

  it('loads and updates personal, professional, and image sections while isolating trainers', async () => {
    const initial = await getTrainerProfileData(ctx, fixedNow);
    expect(initial.profile.personal.fullName).toBe('Yonas Trainer');
    expect(initial.profile.professional.specialties.length).toBeGreaterThan(0);

    const updatedPersonal = await updateTrainerPersonalInfo(
      ctx,
      { fullName: 'Yonas Coach', email: 'yonas.coach@gmail.com', phone: '0911000205' },
      fixedNow
    );
    expect(updatedPersonal.ok).toBe(true);
    if (updatedPersonal.ok) {
      expect(updatedPersonal.profile.personal.fullName).toBe('Yonas Coach');
    }

    const updatedPro = await updateTrainerProfessionalInfo(
      ctx,
      {
        professionalTitle: 'Head Strength Coach',
        bio: 'Updated coaching biography.',
        specialties: ['Strength training', 'Powerlifting'],
        certifications: ['NSCA CSCS'],
        yearsOfExperience: '9',
        languages: ['Amharic', 'English'],
      },
      fixedNow
    );
    expect(updatedPro.ok).toBe(true);
    if (updatedPro.ok) {
      expect(updatedPro.profile.professional.yearsOfExperience).toBe(9);
      expect(updatedPro.profile.professional.certifications).toEqual(['NSCA CSCS']);
    }

    const updatedPhoto = await updateTrainerProfileImage(
      ctx,
      'https://example.com/new-avatar.jpg',
      fixedNow
    );
    expect(updatedPhoto.ok && updatedPhoto.profile.avatarUrl).toBe(
      'https://example.com/new-avatar.jpg'
    );

    // Other trainer remains completely isolated.
    const otherProfile = await getTrainerProfileData(otherTrainerCtx, fixedNow);
    expect(otherProfile.profile.personal.fullName).toBe('Other Trainer');
    expect(otherProfile.profile.avatarUrl).toBeNull();
  });

  it('reflects availability updates from the schedule service and changes password cleanly', async () => {
    const before = await getTrainerProfileData(ctx, fixedNow);
    const added = await upsertAvailabilitySlot(
      { trainerId: ctx.trainerId, gymId: ctx.gymId },
      null,
      {
        dayOfWeek: 0,
        startTime: '10:00',
        endTime: '12:00',
        branchName: 'Bole Main Branch',
        isAvailable: true,
        label: 'Sunday Clinic',
      },
      fixedNow
    );
    expect(added.ok).toBe(true);

    const after = await getTrainerProfileData(ctx, fixedNow);
    expect(after.availability.length).toBe(before.availability.length + 1);

    // Verify existing auth changePassword flow works with demo trainer credentials.
    const signedIn = await login('trainer@gmail.com', '12345678');
    expect(signedIn.ok).toBe(true);
    if (!signedIn.ok) return;

    const changed = await changePassword(signedIn.response.accessToken, '12345678', 'NewPass123');
    expect(changed.ok).toBe(true);
    const oldLogin = await login('trainer@gmail.com', '12345678');
    expect(oldLogin.ok).toBe(false);
    const newLogin = await login('trainer@gmail.com', 'NewPass123');
    expect(newLogin.ok).toBe(true);

    // Restore original demo password so subsequent auth tests remain consistent.
    if (newLogin.ok) {
      await changePassword(newLogin.response.accessToken, 'NewPass123', '12345678');
    }
  });

  it('throws TrainerProfileUnavailableError when mock data is disabled', async () => {
    vi.stubEnv('USE_MOCK_DATA', 'false');
    await expect(getTrainerProfileData(ctx, fixedNow)).rejects.toBeInstanceOf(
      TrainerProfileUnavailableError
    );
  });
});
