export type DeskCheckInStatus = 'ACCEPTED' | 'DENIED';
export type DeskMembershipStatus = 'ACTIVE' | 'PENDING' | 'EXPIRED' | 'CANCELLED';
export type DeskAppointmentStatus =
  'CONFIRMED' | 'PENDING' | 'COMPLETED' | 'NO_SHOW' | 'CANCELLED' | 'DECLINED';

export interface DeskCheckInRecord {
  id: string;
  gymId: string;
  branchName: string;
  memberId: string;
  checkedInAt: string;
  status: DeskCheckInStatus;
}

export interface DeskMembershipSummaryRecord {
  id: string;
  gymId: string;
  memberId: string;
  status: DeskMembershipStatus;
}

export interface DeskAppointmentSummaryRecord {
  id: string;
  gymId: string;
  branchName: string;
  startsAt: string;
  status: DeskAppointmentStatus;
}

export interface DeskDashboardDataset {
  receptionist: {
    id: string;
    fullName: string;
    gymId: string;
    gymName: string;
    branchName: string;
  };
  checkIns: DeskCheckInRecord[];
  memberships: DeskMembershipSummaryRecord[];
  appointments: DeskAppointmentSummaryRecord[];
}

export interface DeskDashboardStats {
  todaysCheckInsCount: number;
  activeMembersCount: number;
  todaysAppointmentsCount: number;
  pendingMembershipsCount: number;
}

export interface DeskDashboardData {
  receptionist: DeskDashboardDataset['receptionist'];
  stats: DeskDashboardStats;
  generatedAt: string;
  source: 'mock' | 'api';
}
