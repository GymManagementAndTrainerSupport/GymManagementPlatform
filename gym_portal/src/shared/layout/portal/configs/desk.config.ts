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
      slug: 'register-member',
      label: 'Register Member',
      icon: 'registration',
      description:
        'Walk-in member registration workflow with plan selection and initial membership sale. Coming soon.',
      sections: [
        'Member Registration Workflow',
        'Membership Selection & Sale',
        'Member Card Issuance',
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
      slug: 'sales-payments',
      label: 'Membership Sales & Payments',
      icon: 'payments',
      description:
        'Handle front-desk membership sales, renewals, cash payments, payment records, and receipts in one workflow.',
      tabs: [
        portalTab(
          'sell',
          'Sell Membership',
          'memberships',
          'Sell a new membership plan to an existing member at the front desk. Coming soon.'
        ),
        portalTab(
          'renew',
          'Renew Membership',
          'progress',
          'Renew expiring or lapsed member subscriptions quickly. Coming soon.'
        ),
        portalTab(
          'cash',
          'Cash Payments',
          'payments',
          'Record verified front-desk cash payments and link them to memberships. Coming soon.'
        ),
        portalTab(
          'records',
          'Payment Records',
          'log',
          'Review daily front-desk payment transactions and statuses. Coming soon.'
        ),
        portalTab(
          'receipts',
          'Receipts',
          'voids',
          'View, print, and reissue official receipts for member payments. Coming soon.'
        ),
      ],
    },
    {
      slug: 'appointments',
      label: 'Appointments',
      icon: 'appointments',
      description:
        'Coordinate front-desk appointment booking, view schedules, and manage session details.',
      tabs: [
        portalTab(
          'overview',
          'Appointment Overview',
          'appointments',
          'View upcoming trainer-member appointments at your branch. Coming soon.'
        ),
        portalTab(
          'booking',
          'Appointment Booking',
          'schedule',
          'Book consultations or coaching sessions on behalf of members. Coming soon.'
        ),
        portalTab(
          'details',
          'Appointment Details',
          'log',
          'Review session participants, trainer assignments, and status updates. Coming soon.'
        ),
      ],
    },
    {
      slug: 'follow-ups',
      label: 'Follow-ups & Inquiries',
      icon: 'notifications',
      description:
        'Stay on top of expiring memberships, scheduled front-desk follow-ups, and prospective join inquiries.',
      tabs: [
        portalTab(
          'expiring',
          'Expiring Memberships',
          'schedule',
          'See memberships expiring soon so receptionists can reach out proactively. Coming soon.'
        ),
        portalTab(
          'list',
          'Follow-up List',
          'notifications',
          'Track scheduled calls and member check-ins assigned to the front desk. Coming soon.'
        ),
        portalTab(
          'inquiries',
          'Join Inquiries',
          'chat',
          'Respond to prospective member inquiries submitted through the gym website. Coming soon.'
        ),
      ],
    },
    {
      slug: 'gym-info',
      label: 'Gym Information',
      icon: 'policies',
      description:
        'Quick reference for published membership plans and branch equipment details when assisting guests.',
      tabs: [
        portalTab(
          'plans',
          'Available Membership Plans',
          'memberships',
          'Compare active membership plans, pricing, and branch coverage rules for walk-in visitors. Coming soon.'
        ),
        portalTab(
          'equipment',
          'Equipment Information',
          'equipment',
          'Inspect available branch equipment and facility details. Coming soon.'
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
      label: 'Register Member',
      icon: 'registration',
      description: 'Member registration workflow and membership sale.',
      activeNavSlug: 'register-member',
    },
    {
      slug: 'membership-sales',
      label: 'Membership Sales & Payments',
      icon: 'memberships',
      description: 'Sell and renew memberships, record cash payments, and issue receipts.',
      activeNavSlug: 'sales-payments',
      defaultTab: 'sell',
    },
    {
      slug: 'renewals',
      label: 'Membership Sales & Payments',
      icon: 'progress',
      description: 'Sell and renew memberships, record cash payments, and issue receipts.',
      activeNavSlug: 'sales-payments',
      defaultTab: 'renew',
    },
    {
      slug: 'cash-payments',
      label: 'Membership Sales & Payments',
      icon: 'payments',
      description: 'Sell and renew memberships, record cash payments, and issue receipts.',
      activeNavSlug: 'sales-payments',
      defaultTab: 'cash',
    },
    {
      slug: 'receipts',
      label: 'Membership Sales & Payments',
      icon: 'voids',
      description: 'Sell and renew memberships, record cash payments, and issue receipts.',
      activeNavSlug: 'sales-payments',
      defaultTab: 'receipts',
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
      label: 'Follow-ups & Inquiries',
      icon: 'schedule',
      description: 'Expiring memberships, follow-ups, and join inquiries.',
      activeNavSlug: 'follow-ups',
      defaultTab: 'expiring',
    },
    {
      slug: 'join-inquiries',
      label: 'Follow-ups & Inquiries',
      icon: 'chat',
      description: 'Expiring memberships, follow-ups, and join inquiries.',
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
