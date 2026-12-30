export type ManagerMemberStatus = 'ACTIVE' | 'INACTIVE';
export type ManagerMembershipStatus = 'ACTIVE' | 'PENDING' | 'EXPIRED' | 'CANCELLED';
export type ManagerTrainerStatus = 'ACTIVE' | 'INACTIVE';
export type ManagerAppointmentStatus =
  'CONFIRMED' | 'PENDING' | 'COMPLETED' | 'NO_SHOW' | 'CANCELLED' | 'DECLINED';

export interface ManagerMemberSummaryRecord {
  id: string;
  gymId: string;
  status: ManagerMemberStatus;
}

export interface ManagerMembershipSummaryRecord {
  id: string;
  gymId: string;
  memberId: string;
  status: ManagerMembershipStatus;
}

export interface ManagerTrainerSummaryRecord {
  id: string;
  gymId: string;
  status: ManagerTrainerStatus;
}

export interface ManagerAppointmentSummaryRecord {
  id: string;
  gymId: string;
  startsAt: string;
  status: ManagerAppointmentStatus;
}

export interface ManagerDashboardDataset {
  manager: {
    id: string;
    fullName: string;
    gymId: string;
    gymName: string;
  };
  members: ManagerMemberSummaryRecord[];
  memberships: ManagerMembershipSummaryRecord[];
  trainers: ManagerTrainerSummaryRecord[];
  appointments: ManagerAppointmentSummaryRecord[];
}

export interface ManagerDashboardStats {
  totalMembersCount: number;
  activeMembershipsCount: number;
  totalTrainersCount: number;
  todaysAppointmentsCount: number;
}

export interface ManagerDashboardData {
  manager: ManagerDashboardDataset['manager'];
  stats: ManagerDashboardStats;
  generatedAt: string;
  source: 'mock' | 'api';
}
