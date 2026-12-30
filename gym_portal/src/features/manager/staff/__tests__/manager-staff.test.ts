import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  filterAndSortStaff,
  resolveInitialRoleFilter,
  validateStaffInput,
} from '../lib/manager-staff-rules';
import { resetMockManagerStaffForTest } from '../mocks/manager-staff.mock';
import {
  ManagerStaffUnavailableError,
  createManagerStaff,
  getManagerStaff,
  setManagerStaffStatus,
  setTrainerProfileVisibility,
  updateManagerStaff,
} from '../services/manager-staff.service';
import type { SaveStaffInput, StaffRole } from '../types/manager-staff.types';

const fixedNow = new Date('2026-12-30T12:00:00.000Z');

const baseTrainerInput: SaveStaffInput = {
  fullName: 'Kidus Coach',
  email: 'kidus.coach@samplegyma.example',
  phone: '0911777888',
  avatarUrl: '',
  role: 'TRAINER',
  branchIds: ['branch-a-bole', 'branch-a-kazanchis'],
  status: 'ACTIVE',
  professionalTitle: 'Strength Coach',
  bio: 'Helps members build safe lifting mechanics.',
  specialties: ['Strength Training', 'Mobility', 'mobility'],
  certifications: ['NASM-CPT'],
  yearsOfExperience: '5',
  languages: ['English', 'Amharic'],
  isPublished: true,
};

describe('manager staff rules and service', () => {
  beforeEach(() => {
    vi.stubEnv('USE_MOCK_DATA', 'true');
    resetMockManagerStaffForTest();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    resetMockManagerStaffForTest();
  });

  it('maps staff tab params to role filters cleanly', () => {
    expect(resolveInitialRoleFilter('receptionists')).toBe('RECEPTIONIST');
    expect(resolveInitialRoleFilter('trainers')).toBe('TRAINER');
    expect(resolveInitialRoleFilter('assignments')).toBe('TRAINER');
    expect(resolveInitialRoleFilter('public-profiles')).toBe('TRAINER');
    expect(resolveInitialRoleFilter(undefined)).toBe('all');
  });

  it('validates role, duplicate email, branch assignment, and trainer experience fields', async () => {
    const data = await getManagerStaff({ gymId: 'mock-gym-a', referenceDate: fixedNow });

    const invalidRole = validateStaffInput(
      { ...baseTrainerInput, role: 'MANAGER' as StaffRole },
      data.staff,
      data.branches
    );
    expect(invalidRole.role).toBeDefined();

    const duplicateEmail = validateStaffInput(
      { ...baseTrainerInput, email: data.staff[0].email },
      data.staff,
      data.branches
    );
    expect(duplicateEmail.email).toBeDefined();

    const noBranch = validateStaffInput(
      { ...baseTrainerInput, branchIds: [] },
      data.staff,
      data.branches
    );
    expect(noBranch.branchIds).toBeDefined();

    const badExp = validateStaffInput(
      { ...baseTrainerInput, yearsOfExperience: '75' },
      data.staff,
      data.branches
    );
    expect(badExp.yearsOfExperience).toBeDefined();
  });

  it('creates and filters receptionist and trainer accounts within gym scope', async () => {
    const createdTrainer = await createManagerStaff(
      { gymId: 'mock-gym-a', referenceDate: fixedNow },
      baseTrainerInput
    );
    expect(createdTrainer.ok).toBe(true);
    if (!createdTrainer.ok) return;

    expect(createdTrainer.staff.role).toBe('TRAINER');
    expect(createdTrainer.staff.branchNames).toEqual(['Bole Main Branch', 'Kazanchis Branch']);
    expect(createdTrainer.staff.trainerProfile?.specialties).toEqual([
      'Strength Training',
      'Mobility',
    ]);
    expect(createdTrainer.staff.trainerProfile?.isPublished).toBe(true);

    const createdReceptionist = await createManagerStaff(
      { gymId: 'mock-gym-a', referenceDate: fixedNow },
      {
        ...baseTrainerInput,
        fullName: 'Bethlehem Desk',
        email: 'beth.desk@samplegyma.example',
        phone: '0911777999',
        role: 'RECEPTIONIST',
        branchIds: ['branch-a-bole'],
      }
    );
    expect(createdReceptionist.ok).toBe(true);
    if (!createdReceptionist.ok) return;
    expect(createdReceptionist.staff.trainerProfile).toBeNull();

    const allGymA = await getManagerStaff({ gymId: 'mock-gym-a', referenceDate: fixedNow });
    const filtered = filterAndSortStaff(allGymA.staff, {
      search: 'kidus',
      role: 'TRAINER',
      branchId: 'branch-a-kazanchis',
      status: 'ACTIVE',
      page: 1,
    });
    expect(filtered.map((item) => item.id)).toEqual([createdTrainer.staff.id]);

    // Ensure gym B does not see gym A records.
    const gymB = await getManagerStaff({ gymId: 'mock-gym-b', referenceDate: fixedNow });
    expect(gymB.staff.some((item) => item.id === createdTrainer.staff.id)).toBe(false);
  });

  it('updates staff details, deactivates without deleting history, and controls trainer visibility', async () => {
    const data = await getManagerStaff({ gymId: 'mock-gym-a', referenceDate: fixedNow });
    const trainer = data.staff.find(
      (item) =>
        item.role === 'TRAINER' && item.status === 'ACTIVE' && item.trainerProfile?.isPublished
    );
    expect(trainer).toBeDefined();

    const originalCreatedAt = trainer!.createdAt;
    const originalLastActive = trainer!.lastActiveAt;

    // Update branch assignment
    const updated = await updateManagerStaff(
      { gymId: 'mock-gym-a', referenceDate: fixedNow },
      trainer!.id,
      {
        ...baseTrainerInput,
        fullName: trainer!.fullName,
        email: trainer!.email,
        phone: trainer!.phone,
        branchIds: ['branch-a-kazanchis'],
        isPublished: true,
      }
    );
    expect(updated.ok).toBe(true);
    if (updated.ok) {
      expect(updated.staff.branchIds).toEqual(['branch-a-kazanchis']);
    }

    // Deactivate: preserves history/lastActive and hides trainer from public directory
    const deactivated = await setManagerStaffStatus(
      { gymId: 'mock-gym-a', referenceDate: fixedNow },
      trainer!.id,
      'INACTIVE'
    );
    expect(deactivated.ok).toBe(true);
    if (!deactivated.ok) return;
    expect(deactivated.staff.status).toBe('INACTIVE');
    expect(deactivated.staff.createdAt).toBe(originalCreatedAt);
    expect(deactivated.staff.lastActiveAt).toBe(originalLastActive);
    expect(deactivated.staff.trainerProfile?.isPublished).toBe(false);

    // Cannot publish while inactive
    const publishBlocked = await setTrainerProfileVisibility(
      { gymId: 'mock-gym-a', referenceDate: fixedNow },
      trainer!.id,
      true
    );
    expect(publishBlocked.ok).toBe(false);

    // Reactivate and publish again
    await setManagerStaffStatus(
      { gymId: 'mock-gym-a', referenceDate: fixedNow },
      trainer!.id,
      'ACTIVE'
    );
    const republished = await setTrainerProfileVisibility(
      { gymId: 'mock-gym-a', referenceDate: fixedNow },
      trainer!.id,
      true
    );
    expect(republished.ok).toBe(true);
    if (republished.ok) {
      expect(republished.staff.trainerProfile?.isPublished).toBe(true);
    }

    // Cross-gym mutation rejected
    const crossGym = await setManagerStaffStatus(
      { gymId: 'mock-gym-b', referenceDate: fixedNow },
      trainer!.id,
      'INACTIVE'
    );
    expect(crossGym.ok).toBe(false);
  });

  it('throws ManagerStaffUnavailableError when mock mode is disabled', async () => {
    vi.stubEnv('USE_MOCK_DATA', 'false');
    await expect(getManagerStaff({ referenceDate: fixedNow })).rejects.toThrow(
      ManagerStaffUnavailableError
    );
  });
});
