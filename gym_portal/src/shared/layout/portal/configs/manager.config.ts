import { portalTab, type PortalConfig } from '../portal-config-shared';

export const managerPortalConfig: PortalConfig = {
  area: 'manager',
  portalName: 'Manager Portal',
  roleLabel: 'Manager',
  accentLabel: 'Gym Operations',
  showNotifications: true,
  nav: [
    {
      slug: 'dashboard',
      label: 'Dashboard',
      icon: 'dashboard',
      description:
        'Your operational command center covering membership summaries, attendance, pending inquiries, and daily activities is coming soon.',
      sections: [
        'Gym Operational Overview',
        'Membership Summaries',
        'Attendance Summaries',
        'Pending Inquiries & Important Activities',
      ],
    },
    {
      slug: 'members',
      label: 'Members',
      icon: 'managers',
      description:
        'Manage the member directory, registrations, active memberships, renewals, cancellations, and website join inquiries.',
      tabs: [
        portalTab(
          'directory',
          'Member Directory',
          'managers',
          'Search and inspect member records and current membership statuses across branches. Coming soon.'
        ),
        portalTab(
          'registration',
          'Member Registration',
          'registration',
          'Register new gym members and review onboarding records. Coming soon.'
        ),
        portalTab(
          'memberships',
          'Memberships & Renewals',
          'memberships',
          'Manage active member subscriptions, freezes, and membership renewals. Coming soon.'
        ),
        portalTab(
          'cancellations',
          'Cancellations',
          'cancellations',
          'Review cancellation requests, record reasons, and finalize terminations. Coming soon.'
        ),
        portalTab(
          'inquiries',
          'Join Inquiries',
          'chat',
          'Track and follow up on prospective member inquiries submitted via your gym website. Coming soon.'
        ),
      ],
    },
    {
      slug: 'staff',
      label: 'Staff & Trainers',
      icon: 'staff',
      description:
        'Manage receptionist and trainer accounts, trainer-member assignments, and public trainer profiles.',
      tabs: [
        portalTab(
          'receptionists',
          'Receptionists',
          'staff',
          'Create and manage front-desk receptionist accounts and branch assignments. Coming soon.'
        ),
        portalTab(
          'trainers',
          'Trainers',
          'workout',
          'Onboard trainer accounts and manage active coaching access across branches. Coming soon.'
        ),
        portalTab(
          'assignments',
          'Trainer Assignments',
          'managers',
          'Assign members to trainers and balance coaching workloads cleanly. Coming soon.'
        ),
        portalTab(
          'public-profiles',
          'Trainer Public Profiles',
          'publicProfile',
          'Review and publish trainer bios, specialties, and certifications to the directory. Coming soon.'
        ),
      ],
    },
    {
      slug: 'membership-plans',
      label: 'Membership Plans',
      icon: 'memberships',
      description:
        'Configure gym membership plans, billing periods, and branch-specific pricing from one place.',
      tabs: [
        portalTab(
          'list',
          'Plan List',
          'memberships',
          'Review all active and draft membership plans offered by your gym. Coming soon.'
        ),
        portalTab(
          'editor',
          'Create & Edit Plans',
          'log',
          'Create new membership tiers, set durations, and define branch eligibility. Coming soon.'
        ),
        portalTab(
          'pricing',
          'Monthly & Yearly Pricing',
          'payments',
          'Manage transparent monthly, quarterly, and annual plan pricing. Coming soon.'
        ),
        portalTab(
          'branch-pricing',
          'Branch-Specific Pricing',
          'branches',
          'Customize plan pricing and availability per gym branch. Coming soon.'
        ),
      ],
    },
    {
      slug: 'branches',
      label: 'Branches & Facilities',
      icon: 'branches',
      description:
        'Manage your gym branches, published weekly opening hours, and branch equipment inventory.',
      tabs: [
        portalTab(
          'list',
          'Branches',
          'branches',
          'Manage branch addresses, map coordinates, and branch contact information. Coming soon.'
        ),
        portalTab(
          'hours',
          'Opening Hours',
          'schedule',
          'Set weekly opening schedules and holiday hours for each branch. Coming soon.'
        ),
        portalTab(
          'equipment',
          'Equipment',
          'equipment',
          'Maintain the equipment and muscle-group inventory available at each branch. Coming soon.'
        ),
      ],
    },
    {
      slug: 'appointments',
      label: 'Appointments',
      icon: 'appointments',
      description:
        'Oversee coaching appointments, booking visibility, and schedule utilization across branches.',
      tabs: [
        portalTab(
          'overview',
          'Appointment Overview',
          'appointments',
          'View scheduled trainer-member appointments across your gym. Coming soon.'
        ),
        portalTab(
          'management',
          'Booking & Scheduling',
          'schedule',
          'Manage booking rules, rescheduling, and branch scheduling visibility. Coming soon.'
        ),
      ],
    },
    {
      slug: 'payments',
      label: 'Payments',
      icon: 'payments',
      description:
        'Track cash and online payments, inspect transaction details, authorize payment voids, and issue receipts.',
      tabs: [
        portalTab(
          'records',
          'Payment Records',
          'payments',
          'Review all member payments, transaction details, and settlement statuses. Coming soon.'
        ),
        portalTab(
          'channels',
          'Cash & Online Payments',
          'memberships',
          'Filter and reconcile front-desk cash payments alongside Chapa online payments. Coming soon.'
        ),
        portalTab(
          'voids',
          'Payment Voids',
          'cancellations',
          'Review and authorize payment void requests with full audit tracking. Coming soon.'
        ),
        portalTab(
          'receipts',
          'Receipts',
          'voids',
          'Look up, print, and reissue official member payment receipts. Coming soon.'
        ),
      ],
    },
    {
      slug: 'website',
      label: 'Gym Website',
      icon: 'publicProfile',
      description:
        'Manage your gym’s own public website profile, template branding, policies, and frequently asked questions.',
      tabs: [
        portalTab(
          'public-profile',
          'Public Profile',
          'publicProfile',
          'Edit your gym’s public story, gallery, services, and published listing details. Coming soon.'
        ),
        portalTab(
          'branding',
          'Branding',
          'branding',
          'Select your gym website template and customize brand accent colors. Coming soon.'
        ),
        portalTab(
          'policies',
          'Policies',
          'audit',
          'Publish gym rules, membership policies, and cancellation terms. Coming soon.'
        ),
        portalTab(
          'faqs',
          'FAQs',
          'policies',
          'Maintain helpful frequently asked questions displayed on your gym website. Coming soon.'
        ),
      ],
    },
    {
      slug: 'reports',
      label: 'Reports',
      icon: 'reports',
      description:
        'Analyze gym operations, membership retention, branch attendance, and financial performance.',
      tabs: [
        portalTab(
          'operational',
          'Operational Reports',
          'reports',
          'Monitor daily gym operations, inquiries, and branch utilization. Coming soon.'
        ),
        portalTab(
          'membership',
          'Membership Reports',
          'memberships',
          'Track new sign-ups, renewals, expirations, and cancellations. Coming soon.'
        ),
        portalTab(
          'attendance',
          'Attendance Reports',
          'attendance',
          'Analyze peak check-in hours and visit patterns by branch. Coming soon.'
        ),
        portalTab(
          'financial',
          'Financial Reports',
          'payments',
          'Review collected revenue across membership plans and payment methods. Coming soon.'
        ),
      ],
    },
    {
      slug: 'assistant',
      label: 'Business Assistant',
      icon: 'assistant',
      description:
        'AI-powered business assistant for operational summaries and gym insights (subject to package permissions). Coming soon.',
      sections: ['AI Operational Q&A', 'Package Permission Status'],
    },
    {
      slug: 'gym-settings',
      label: 'Gym Settings',
      icon: 'settings',
      description:
        'Configure general gym rules, operational defaults, and system-supported preferences.',
      tabs: [
        portalTab(
          'general',
          'General Configuration',
          'settings',
          'Manage core gym configuration, check-in rules, and branch defaults. Coming soon.'
        ),
        portalTab(
          'preferences',
          'System Preferences',
          'limits',
          'Configure operational alerts, notification defaults, and workflow rules. Coming soon.'
        ),
      ],
    },
  ],
  aliases: [
    {
      slug: 'profile',
      label: 'My Profile',
      icon: 'profile',
      description: 'Manage your manager account details and personal preferences. Coming soon.',
      activeNavSlug: 'gym-settings',
      sections: ['Manager Account Details', 'Personal Preferences'],
    },
    {
      slug: 'settings',
      label: 'Gym Settings',
      icon: 'settings',
      description: 'General gym configuration and system preferences.',
      activeNavSlug: 'gym-settings',
      defaultTab: 'general',
    },
    {
      slug: 'branding',
      label: 'Gym Website',
      icon: 'branding',
      description: 'Public profile, branding, policies, and FAQs.',
      activeNavSlug: 'website',
      defaultTab: 'branding',
    },
    {
      slug: 'policies',
      label: 'Gym Website',
      icon: 'policies',
      description: 'Public profile, branding, policies, and FAQs.',
      activeNavSlug: 'website',
      defaultTab: 'policies',
    },
    {
      slug: 'receptionists',
      label: 'Staff & Trainers',
      icon: 'staff',
      description: 'Receptionists, trainers, assignments, and public profiles.',
      activeNavSlug: 'staff',
      defaultTab: 'receptionists',
    },
    {
      slug: 'trainers',
      label: 'Staff & Trainers',
      icon: 'workout',
      description: 'Receptionists, trainers, assignments, and public profiles.',
      activeNavSlug: 'staff',
      defaultTab: 'trainers',
    },
    {
      slug: 'trainer-assignments',
      label: 'Staff & Trainers',
      icon: 'managers',
      description: 'Receptionists, trainers, assignments, and public profiles.',
      activeNavSlug: 'staff',
      defaultTab: 'assignments',
    },
    {
      slug: 'trainer-profiles',
      label: 'Staff & Trainers',
      icon: 'publicProfile',
      description: 'Receptionists, trainers, assignments, and public profiles.',
      activeNavSlug: 'staff',
      defaultTab: 'public-profiles',
    },
    {
      slug: 'membership-pricing',
      label: 'Membership Plans',
      icon: 'payments',
      description: 'Plan list, creation/editing, and pricing.',
      activeNavSlug: 'membership-plans',
      defaultTab: 'pricing',
    },
    {
      slug: 'equipment',
      label: 'Branches & Facilities',
      icon: 'equipment',
      description: 'Branches, opening hours, and equipment.',
      activeNavSlug: 'branches',
      defaultTab: 'equipment',
    },
    {
      slug: 'join-inquiries',
      label: 'Members',
      icon: 'chat',
      description: 'Member directory, registrations, memberships, and inquiries.',
      activeNavSlug: 'members',
      defaultTab: 'inquiries',
    },
    {
      slug: 'memberships',
      label: 'Members',
      icon: 'card',
      description: 'Member directory, registrations, memberships, and inquiries.',
      activeNavSlug: 'members',
      defaultTab: 'memberships',
    },
    {
      slug: 'cancellations',
      label: 'Members',
      icon: 'cancellations',
      description: 'Member directory, registrations, memberships, and inquiries.',
      activeNavSlug: 'members',
      defaultTab: 'cancellations',
    },
    {
      slug: 'payment-voids',
      label: 'Payments',
      icon: 'voids',
      description: 'Payment records, channels, voids, and receipts.',
      activeNavSlug: 'payments',
      defaultTab: 'voids',
    },
  ],
};
