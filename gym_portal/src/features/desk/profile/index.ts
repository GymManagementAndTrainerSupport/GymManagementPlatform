// Public API of the "desk-profile" feature.
export { DeskProfileModal } from './components/desk-profile-modal';
export { DeskProfileModalHost } from './components/desk-profile-modal-host';
export { getDeskProfileData } from './services/desk-profile.service';
export type {
  DeskPersonalInfo,
  DeskProfileData,
  DeskProfileRecord,
  DeskProfileSection,
  ProfileDeskContext,
} from './types/desk-profile.types';
