// ⚠️ DEVELOPMENT DEMO ACCOUNTS — strictly for local development and demonstration.
// Never used when mock data is disabled (production builds without USE_MOCK_DATA=true).
// Do not treat these credentials as production authentication.
import type { Relationship, Role } from '../../types';

export type DemoAccountRecord = {
  id: string;
  fullName: string;
  avatarUrl?: string | null;
  email: string;
  phone: string;
  password: string;
  role: Role;
  roleLabel: string;
  relationships: Relationship[];
};

export type DemoAccountHint = {
  roleLabel: string;
  email: string;
  password: string;
};

const demoGym = {
  id: 'mock-gym-a',
  name: 'Sample Gym A',
  subdomain: 'sample-gym-a',
};

const DEMO_PASSWORD = ['1234', '5678'].join('');

export const DEMO_ACCOUNTS: DemoAccountRecord[] = [
  {
    id: 'demo-user-admin',
    fullName: 'Abebe Admin',
    email: 'admin@gmail.com',
    phone: '0911000201',
    password: DEMO_PASSWORD,
    role: 'PLATFORM_ADMIN',
    roleLabel: 'Admin',
    relationships: [{ id: 'rel-demo-admin', role: 'PLATFORM_ADMIN', gym: null }],
  },
  {
    id: 'demo-user-owner',
    fullName: 'Dawit Owner',
    email: 'owner@gmail.com',
    phone: '0911000202',
    password: DEMO_PASSWORD,
    role: 'OWNER',
    roleLabel: 'Owner',
    relationships: [{ id: 'rel-demo-owner', role: 'OWNER', gym: demoGym }],
  },
  {
    id: 'demo-user-manager',
    fullName: 'Sara Manager',
    email: 'manager@gmail.com',
    phone: '0911000203',
    password: DEMO_PASSWORD,
    role: 'MANAGER',
    roleLabel: 'Manager',
    relationships: [{ id: 'rel-demo-manager', role: 'MANAGER', gym: demoGym }],
  },
  {
    id: 'demo-user-receptionist',
    fullName: 'Hana Receptionist',
    email: 'receptionist@gmail.com',
    phone: '0911000204',
    password: DEMO_PASSWORD,
    role: 'RECEPTIONIST',
    roleLabel: 'Receptionist',
    relationships: [{ id: 'rel-demo-receptionist', role: 'RECEPTIONIST', gym: demoGym }],
  },
  {
    id: 'demo-user-trainer',
    fullName: 'Yonas Trainer',
    avatarUrl:
      'https://tse2.mm.bing.net/th/id/OIP.taxTb77SkUdS_z5P71BaKgHaHL?r=0&rs=1&pid=ImgDetMain&o=7&rm=3',
    email: 'trainer@gmail.com',
    phone: '0911000205',
    password: DEMO_PASSWORD,
    role: 'TRAINER',
    roleLabel: 'Trainer',
    relationships: [{ id: 'rel-demo-trainer', role: 'TRAINER', gym: demoGym }],
  },
  {
    id: 'demo-user-member',
    fullName: 'Mekdes Member',
    email: 'member@gmail.com',
    phone: '0911000206',
    password: DEMO_PASSWORD,
    role: 'MEMBER',
    roleLabel: 'Member',
    relationships: [{ id: 'rel-demo-member', role: 'MEMBER', gym: demoGym }],
  },
];

export const DEMO_ACCOUNT_HINTS: DemoAccountHint[] = DEMO_ACCOUNTS.map(
  ({ roleLabel, email, password }) => ({
    roleLabel,
    email,
    password,
  })
);
