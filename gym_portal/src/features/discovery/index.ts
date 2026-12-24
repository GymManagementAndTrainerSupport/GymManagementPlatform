// Public API of the "discovery" feature.
// Export only what pages and other features are allowed to use.
export { getFeaturedGyms, onlyActiveGyms } from './api/get-featured-gyms';
export { GymPreviewCard, GymPreviewCardSkeleton } from './components/gym-preview-card';
export type { FeaturedGymsResult, GymPreview, MembershipBillingPeriod } from './types';
