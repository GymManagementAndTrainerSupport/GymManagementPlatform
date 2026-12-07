// ⚠️ DEVELOPMENT SAMPLE DATA — not real platform pricing, limits or AI allowances.
//
// Everything mock for platform packages lives in this folder. It is loaded only when mock data is
// enabled (see shared/lib/mock-data.ts), and only through ../platform-packages-api.ts.
// To switch to the real backend: delete this folder and the `isMockDataEnabled()` branch in
// ../platform-packages-api.ts. Nothing else imports it.
//
// Names start with "Sample" so the data can't pass for real packages.
import type { PlatformPackage } from '../../types';

export const mockPackages: PlatformPackage[] = [
  {
    id: 'mock-package-a',
    name: 'Sample Package A',
    description: 'Development placeholder for a single-branch gym.',
    isActive: true,
    isFeatured: false,
    price: 1500,
    currency: 'ETB',
    billingPeriod: 'month',
    maxBranches: 1,
    maxMembers: 150,
    maxTrainers: 5,
    aiCapabilities: [],
    aiMonthlyRequestLimit: null,
    features: ['Member and membership management', 'Attendance check-in'],
  },
  {
    id: 'mock-package-b',
    name: 'Sample Package B',
    description: 'Development placeholder for a gym with a few branches.',
    isActive: true,
    isFeatured: true,
    price: 4000,
    currency: 'ETB',
    billingPeriod: 'month',
    maxBranches: 3,
    maxMembers: 600,
    maxTrainers: 20,
    aiCapabilities: ['Member chatbot', 'Progress insights'],
    aiMonthlyRequestLimit: 2000,
    features: ['Member and membership management', 'Attendance check-in', 'Business reports'],
  },
  {
    id: 'mock-package-c',
    name: 'Sample Package C',
    description: 'Development placeholder for a package without resource limits.',
    isActive: true,
    isFeatured: false,
    price: 90000,
    currency: 'ETB',
    billingPeriod: 'year',
    maxBranches: null,
    maxMembers: null,
    maxTrainers: null,
    aiCapabilities: ['Member chatbot', 'Progress insights', 'Business assistant'],
    aiMonthlyRequestLimit: 'unlimited',
    features: ['Member and membership management', 'Attendance check-in', 'Business reports'],
  },
  // Inactive: must never be shown publicly.
  {
    id: 'mock-package-retired',
    name: 'Sample Package (retired)',
    description: 'Inactive package used to check that only active packages are listed.',
    isActive: false,
    isFeatured: false,
    price: 500,
    currency: 'ETB',
    billingPeriod: 'month',
    maxBranches: 1,
    maxMembers: 50,
    maxTrainers: 1,
    aiCapabilities: [],
    aiMonthlyRequestLimit: null,
    features: [],
  },
];

export async function mockFetchPackages(): Promise<PlatformPackage[]> {
  await new Promise((resolve) => setTimeout(resolve, 200));
  return mockPackages;
}
