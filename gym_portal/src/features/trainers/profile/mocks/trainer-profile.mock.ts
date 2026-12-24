// ⚠️ DEVELOPMENT SAMPLE DATA — isolated trainer profile records kept in memory on globalThis
// for local development while gym_services identity/trainer profile endpoints are unimplemented.
// Access only via trainer-profile.service.ts.
import type { ProfileTrainerContext, TrainerProfileRecord } from '../types/trainer-profile.types';

const DEFAULT_AVATAR_URL =
  'https://tse2.mm.bing.net/th/id/OIP.taxTb77SkUdS_z5P71BaKgHaHL?r=0&rs=1&pid=ImgDetMain&o=7&rm=3';

const GLOBAL_KEY = '__gym_portal_trainer_profile_store__';

type ProfileStore = Map<string, TrainerProfileRecord>;

type GlobalWithProfileStore = typeof globalThis & {
  [GLOBAL_KEY]?: ProfileStore;
};

function seedProfileRecord(ctx: ProfileTrainerContext, referenceDate: Date): TrainerProfileRecord {
  const gymId = ctx.gymId ?? 'mock-gym-a';
  const isDemoTrainer = ctx.trainerId === 'demo-user-trainer';

  return {
    trainerId: ctx.trainerId,
    gymId,
    gymName: ctx.gymName ?? (gymId === 'mock-gym-b' ? 'Sample Gym B' : 'Sample Gym A'),
    branches:
      gymId === 'mock-gym-b'
        ? ['Piassa Branch']
        : ['Bole Main Branch', 'Kazanchis Branch'],
    avatarUrl: isDemoTrainer ? (ctx.sessionAvatarUrl ?? DEFAULT_AVATAR_URL) : (ctx.sessionAvatarUrl ?? null),
    personal: {
      fullName: ctx.sessionFullName ?? (isDemoTrainer ? 'Yonas Trainer' : 'Assigned Trainer'),
      email: isDemoTrainer ? 'trainer@gmail.com' : 'coach@sample.example',
      phone: isDemoTrainer ? '0911000205' : '0911000102',
    },
    professional: {
      professionalTitle: isDemoTrainer
        ? 'Strength & Conditioning Coach'
        : 'Certified Fitness Trainer',
      bio: 'Coaches progressive barbell strength, body recomposition, and joint-friendly conditioning tailored to individual fitness profiles.',
      specialties: ['Strength training', 'Muscle hypertrophy', 'Conditioning', 'Mobility'],
      certifications: ['Certified Strength & Conditioning Specialist', 'First Aid & CPR'],
      yearsOfExperience: 7,
      languages: ['Amharic', 'English'],
      isPublished: true,
    },
    updatedAt: referenceDate.toISOString(),
  };
}

export function getOrSeedMockProfile(
  ctx: ProfileTrainerContext,
  referenceDate: Date = new Date()
): TrainerProfileRecord {
  const g = globalThis as GlobalWithProfileStore;
  if (!g[GLOBAL_KEY]) {
    g[GLOBAL_KEY] = new Map();
  }
  const gymId = ctx.gymId ?? 'mock-gym-a';
  const key = `${ctx.trainerId}::${gymId}`;
  let record = g[GLOBAL_KEY].get(key);
  if (!record) {
    record = seedProfileRecord(ctx, referenceDate);
    g[GLOBAL_KEY].set(key, record);
  }
  return record;
}

export function resetMockProfileStoreForTests() {
  const g = globalThis as GlobalWithProfileStore;
  g[GLOBAL_KEY]?.clear();
}
