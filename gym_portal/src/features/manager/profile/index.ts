// Public API of the "manager-profile" feature.
export { ManagerProfileModal } from './components/manager-profile-modal';
export { ManagerProfileModalHost } from './components/manager-profile-modal-host';
export { getManagerProfileData } from './services/manager-profile.service';
export type {
  ManagerGender,
  ManagerPersonalInfo,
  ManagerProfileData,
  ManagerProfileRecord,
  ManagerProfileSection,
  ProfileManagerContext,
} from './types/manager-profile.types';
