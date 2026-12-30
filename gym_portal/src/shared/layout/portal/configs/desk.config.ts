import { portalTab, type PortalConfig } from '../portal-config-shared';

export const deskPortalConfig: PortalConfig = {
  area: 'desk',
  portalName: 'Receptionist Portal',
  roleLabel: 'Receptionist',
  accentLabel: 'Front Desk',
  showNotifications: true,
  nav: [
    {
      slug: 'dashboard',
      label: 'Dashboard',
      icon: 'dashboard',
      description:
        'Your front-desk hub for current branch activity, recent check-ins, expiring memberships, and pending follow-ups is coming soon.',
      sections: [
        'Current Branch Summary',
        'Recent Check-ins',
        'Expiring Memberships',
        'Pending Follow-ups',
        'Important Daily Activities',
      ],
    },
    {
      slug: 'members',
      label: 'Members',
      icon: 'managers',
      description:
        'Look up gym members, inspect member details, and verify active membership eligibility.',
      tabs: [
        portalTab(
          'directory',
          'Member Directory',
          'managers',
          'Search members by name, phone number, or member code. Coming soon.'
        ),
        portalTab(
          'details',
          'Member Details',
          'profile',
          'View member contact details, home branch, and assigned trainer. Coming soon.'
        ),
        portalTab(
          'membership-info',
          'Membership Information',
          'memberships',
          'Verify plan coverage, expiration dates, and branch access rules. Coming soon.'
        ),
      ],
    },
    {
      slug: 'check-in',
      label: 'Check-in',
      icon: 'attendance',
      description:
        'Perform manual front-desk check-ins, monitor live branch attendance, and review check-in records.',
      tabs: [
        portalTab(
          'manual',
          'Manual Check-in',
          'card',
          'Check members in manually by member code or phone when QR scanning is unavailable. Coming soon.'
        ),
        portalTab(
          'feed',
          'Recent Attendance Feed',
          'attendance',
          'Watch live branch arrivals and verify entry status in real time. Coming soon.'
        ),
        portalTab(
          'records',
          'Attendance Records',
          'log',
          'Review historical check-in records and denied entry logs for your branch. Coming soon.'
        ),
      ],
    },
    {
      slug: 'sales',
      label: 'Sales',
      icon: 'payments',
      description:
        'Handle front-desk membership sales, renewals, cash or Chapa payment collection, and receipts.',
      tabs: [
        portalTab(
          'sell',
          'New Sale',
          'memberships',
          'Sell a new membership plan to an existing or newly registered member.'
        ),
        portalTab(
          'renew',
          'Renew Membership',
          'progress',
          'Renew expiring or lapsed member subscriptions quickly.'
        ),
        portalTab(
          'cash',
          'Payments',
          'payments',
          'Record cash payments or confirm Chapa transactions and issue receipts.'
        ),
      ],
    },
    {
      slug: 'appointments',
      label: 'Appointments',
      icon: 'appointments',
      description:
        'Coordinate front-desk appointment booking and view upcoming sessions at your branches.',
      tabs: [
        portalTab(
          'overview',
          'Appointment Overview',
          'appointments',
          'View today and upcoming trainer-member appointments at your gym.'
        ),
        portalTab(
          'booking',
          'Appointment Booking',
          'schedule',
          'Book consultations, assessments, or coaching sessions on behalf of members.'
        ),
        portalTab(
          'details',
          'Appointment Details',
          'log',
          'Review session participants, trainer assignments, and status updates.'
        ),
      ],
    },
    {
      slug: 'follow-ups',
      label: 'Inquiries',
      icon: 'notifications',
      description:
        'Manage prospective member inquiries, schedule follow-ups, and register new members.',
      tabs: [
        portalTab(
          'inquiries',
          'Inquiries',
          'chat',
          'Review prospective member inquiries, schedule follow-ups, and convert leads to members.'
        ),
        portalTab(
          'list',
          'Follow-ups',
          'notifications',
          'Track pending and overdue front-desk follow-ups directly within Inquiries.'
        ),
        portalTab(
          'expiring',
          'Needs Attention',
          'schedule',
          'Identify prospective member inquiries requiring immediate follow-up.'
        ),
      ],
    },
    {
      slug: 'lockers',
      label: 'Lockers',
      icon: 'lockers',
      description:
        'View the branch locker wall, assign lockers to active members, change lockers, and manage independent locker rentals.',
      tabs: [
        portalTab(
          'wall',
          'Locker Wall',
          'lockers',
          'Inspect available, occupied, and reserved lockers across the branch.'
        ),
      ],
    },
    {
      slug: 'gym-info',
      label: 'Gym Information',
      icon: 'policies',
      description:
        'Read-only reference for gym details, assigned branch information, operating hours, and staff contacts.',
      tabs: [
        portalTab(
          'overview',
          'Gym & Branch Details',
          'policies',
          'View gym overview, assigned branch facilities, weekly operating hours, and key contacts.'
        ),
      ],
    },
    {
      slug: 'profile',
      label: 'My Profile',
      icon: 'profile',
      description:
        'View your receptionist profile, branch assignment, and personal account settings.',
      tabs: [
        portalTab(
          'info',
          'Receptionist Profile',
          'profile',
          'Review your receptionist account details and assigned gym branch. Coming soon.'
        ),
        portalTab(
          'settings',
          'Account Settings',
          'settings',
          'Update password security and portal display preferences. Coming soon.'
        ),
      ],
    },
  ],
  aliases: [
    {
      slug: 'member-registration',
      label: 'Members',
      icon: 'registration',
      description: 'Member registration workflow and membership lookup.',
      activeNavSlug: 'members',
    },
    {
      slug: 'sales-payments',
      label: 'Sales',
      icon: 'payments',
      description: 'Handle front-desk membership sales, renewals, payments, and receipts.',
      activeNavSlug: 'sales',
    },
    {
      slug: 'membership-sales',
      label: 'Sales',
      icon: 'memberships',
      description: 'Sell and renew memberships, record cash payments, and issue receipts.',
      activeNavSlug: 'sales',
      defaultTab: 'sell',
    },
    {
      slug: 'renewals',
      label: 'Sales',
      icon: 'progress',
      description: 'Sell and renew memberships, record cash payments, and issue receipts.',
      activeNavSlug: 'sales',
      defaultTab: 'renew',
    },
    {
      slug: 'cash-payments',
      label: 'Sales',
      icon: 'payments',
      description: 'Sell and renew memberships, record cash payments, and issue receipts.',
      activeNavSlug: 'sales',
      defaultTab: 'cash',
    },
    {
      slug: 'receipts',
      label: 'Sales',
      icon: 'voids',
      description: 'Sell and renew memberships, record cash payments, and issue receipts.',
      activeNavSlug: 'sales',
    },
    {
      slug: 'attendance',
      label: 'Check-in',
      icon: 'attendance',
      description: 'Manual member check-in, attendance feed, and attendance records.',
      activeNavSlug: 'check-in',
      defaultTab: 'feed',
    },
    {
      slug: 'expiring-memberships',
      label: 'Inquiries',
      icon: 'schedule',
      description: 'Manage prospective member inquiries and scheduled follow-ups.',
      activeNavSlug: 'follow-ups',
      defaultTab: 'expiring',
    },
    {
      slug: 'join-inquiries',
      label: 'Inquiries',
      icon: 'chat',
      description: 'Manage prospective member inquiries and scheduled follow-ups.',
      activeNavSlug: 'follow-ups',
      defaultTab: 'inquiries',
    },
    {
      slug: 'membership-plans',
      label: 'Gym Information',
      icon: 'memberships',
      description: 'Available membership plans and equipment information.',
      activeNavSlug: 'gym-info',
      defaultTab: 'plans',
    },
    {
      slug: 'equipment',
      label: 'Gym Information',
      icon: 'equipment',
      description: 'Available membership plans and equipment information.',
      activeNavSlug: 'gym-info',
      defaultTab: 'equipment',
    },
    {
      slug: 'trainer-assignment',
      label: 'Members',
      icon: 'staff',
      description: 'Member directory, member details, and membership information.',
      activeNavSlug: 'members',
      defaultTab: 'details',
    },
    {
      slug: 'settings',
      label: 'My Profile',
      icon: 'settings',
      description: 'Receptionist profile and account settings.',
      activeNavSlug: 'profile',
      defaultTab: 'settings',
    },
  ],
};
