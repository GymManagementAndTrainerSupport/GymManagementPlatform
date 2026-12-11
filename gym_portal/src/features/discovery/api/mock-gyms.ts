// ⚠️ DEVELOPMENT SAMPLE DATA — not real gyms or prices (the platform serves Addis Ababa, so the
// sample gyms are placed in its sub-cities, but no real gym is described).
// Used only when mock data is enabled (see shared/lib/mock-data.ts) until the backend exposes
// public gym discovery. Names start with "Sample" so it can't pass for real data. Delete once the API is wired.
import type { GymPreview } from '../types';

export const mockGyms: GymPreview[] = [
  {
    id: 'mock-gym-a',
    slug: 'sample-gym-a',
    name: 'Sample Gym A',
    isActive: true,
    logoUrl: null,
    coverImageUrl: '/images/mock/gyms/mock-gym-1.jpg',
    location: { city: 'Addis Ababa', area: 'Kirkos' },
    services: ['Strength training', 'Group classes', 'Personal training'],
    facilities: ['Free weights', 'Cardio machines', 'Locker rooms'],
    startingMembership: { amount: 1000, currency: 'ETB', period: 'month' },
  },
  {
    id: 'mock-gym-b',
    slug: 'sample-gym-b',
    name: 'Sample Gym B',
    isActive: true,
    logoUrl: null,
    coverImageUrl: '/images/mock/gyms/mock-gym-2.jpg',
    location: { city: 'Addis Ababa', area: 'Lideta' },
    services: ['Weightlifting', 'Conditioning'],
    facilities: ['Dumbbell racks', 'Squat racks', 'Showers'],
    startingMembership: null,
  },
  {
    id: 'mock-gym-c',
    slug: 'sample-gym-c',
    name: 'Sample Gym C',
    isActive: true,
    logoUrl: null,
    coverImageUrl: null,
    location: { city: 'Addis Ababa', area: 'Bole' },
    services: ['Personal training', 'Nutrition guidance'],
    facilities: ['Free weights', 'Functional area'],
    startingMembership: { amount: 2500, currency: 'ETB', period: 'quarter' },
  },
  {
    // Inactive on purpose: proves inactive gyms are filtered out of public listings.
    id: 'mock-gym-d',
    slug: 'sample-gym-d',
    name: 'Sample Gym D (inactive)',
    isActive: false,
    logoUrl: null,
    coverImageUrl: null,
    location: { city: 'Addis Ababa', area: null },
    services: [],
    facilities: [],
    startingMembership: null,
  },
];
