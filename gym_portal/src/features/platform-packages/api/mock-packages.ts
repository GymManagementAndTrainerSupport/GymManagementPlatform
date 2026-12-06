// ⚠️ DEVELOPMENT SAMPLE DATA — not real platform pricing or limits.
// Used only when mock data is enabled (see shared/lib/mock-data.ts) until the backend exposes
// the platform package configuration. Names start with "Sample" so it can't pass for real data. Delete once the API is wired.
import type { PlatformPackage } from '../types';

export const mockPackages: PlatformPackage[] = [
  {
    id: 'mock-package-a',
    name: 'Sample Package A',
    description: 'Development placeholder for a single-branch package.',
    isActive: true,
    price: 1500,
    currency: 'ETB',
    billingPeriod: 'month',
    maxBranches: 1,
    maxMembers: 150,
    maxTrainers: 5,
    aiCapabilities: [],
  },
  {
    id: 'mock-package-b',
    name: 'Sample Package B',
    description: 'Development placeholder for a multi-branch package.',
    isActive: true,
    price: 4000,
    currency: 'ETB',
    billingPeriod: 'month',
    maxBranches: 3,
    maxMembers: 600,
    maxTrainers: 20,
    aiCapabilities: ['Member chatbot', 'Progress insights'],
  },
  {
    id: 'mock-package-c',
    name: 'Sample Package C',
    description: 'Development placeholder for a package without limits.',
    isActive: true,
    price: 90000,
    currency: 'ETB',
    billingPeriod: 'year',
    maxBranches: null,
    maxMembers: null,
    maxTrainers: null,
    aiCapabilities: ['Member chatbot', 'Progress insights', 'Business assistant'],
  },
];
