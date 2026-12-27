import { portalTab, type PortalConfig } from '../portal-config-shared';

export const ownerPortalConfig: PortalConfig = {
  area: 'owner',
  portalName: 'Owner Portal',
  roleLabel: 'Owner',
  accentLabel: 'Business Governance',
  showNotifications: true,
  nav: [
    {
      slug: 'dashboard',
      label: 'Dashboard',
      icon: 'dashboard',
      description:
        'Your executive overview covering business performance, membership and financial summaries, and key business activity is coming soon.',
      sections: [
        'Business Overview',
        'Membership & Financial Summaries',
        'Relevant Business Activity',
      ],
    },
    {
      slug: 'reports',
      label: 'Business Reports',
      icon: 'reports',
      description:
        'Review high-level business performance, financial reports, and membership trends across your gym.',
      tabs: [
        portalTab(
          'performance',
          'Performance Reports',
          'reports',
          'Analyze branch growth, retention trends, and overall business KPIs. Coming soon.'
        ),
        portalTab(
          'financial',
          'Financial Reports',
          'payments',
          'Track revenue summaries, payment channel breakdowns, and net collections. Coming soon.'
        ),
        portalTab(
          'membership',
          'Membership Reports',
          'memberships',
          'Monitor active member counts, renewals, and plan distribution across branches. Coming soon.'
        ),
      ],
    },
    {
      slug: 'subscription',
      label: 'Platform Subscription',
      icon: 'subscription',
      description:
        'Manage your gym’s platform subscription package, status, limits, and platform payment history.',
      tabs: [
        portalTab(
          'package',
          'Current Platform Package',
          'subscription',
          'Inspect your active platform package tier, branch allowance, member/trainer limits, and AI quotas. Coming soon.'
        ),
        portalTab(
          'status',
          'Subscription Status & Details',
          'audit',
          'View renewal dates, subscription status, and upgrade or renewal options. Coming soon.'
        ),
        portalTab(
          'payments',
          'Subscription Payment History',
          'payments',
          'Review past Chapa platform subscription payments, invoices, and confirmations. Coming soon.'
        ),
      ],
    },
    {
      slug: 'managers',
      label: 'Manager Accounts',
      icon: 'managers',
      description:
        'Invite, review, and govern manager accounts responsible for day-to-day gym operations.',
      tabs: [
        portalTab(
          'list',
          'Manager Account List',
          'managers',
          'View active and pending manager accounts assigned to your gym. Coming soon.'
        ),
        portalTab(
          'invitations',
          'Manager Invitations',
          'registration',
          'Send invitations and manage onboarding status for new gym managers. Coming soon.'
        ),
        portalTab(
          'management',
          'Account Management',
          'staff',
          'Activate, deactivate, or update manager access across your gym business. Coming soon.'
        ),
      ],
    },
    {
      slug: 'audit-log',
      label: 'Audit Log',
      icon: 'audit',
      description:
        'Inspect business-level audit records for sensitive account, billing, and governance actions. Coming soon.',
      sections: [
        'Governance & Billing Events',
        'Manager Account Changes',
        'Filterable Audit Trail',
      ],
    },
    {
      slug: 'assistant',
      label: 'Business Assistant',
      icon: 'assistant',
      description:
        'AI-powered business assistant for revenue, retention, and operational insights (subject to package permissions). Coming soon.',
      sections: ['AI Business Q&A', 'Package Permission Status'],
    },
    {
      slug: 'profile',
      label: 'My Profile',
      icon: 'profile',
      description:
        'Manage your owner account details and business-level account settings.',
      tabs: [
        portalTab(
          'info',
          'Owner Account Information',
          'profile',
          'View and update your personal contact information as the gym owner. Coming soon.'
        ),
        portalTab(
          'settings',
          'Account Settings',
          'settings',
          'Configure password security, language, and notification preferences. Coming soon.'
        ),
      ],
    },
  ],
  aliases: [
    {
      slug: 'payments',
      label: 'Platform Subscription',
      icon: 'payments',
      description: 'Platform subscription details and payment history.',
      activeNavSlug: 'subscription',
      defaultTab: 'payments',
    },
    {
      slug: 'settings',
      label: 'My Profile',
      icon: 'settings',
      description: 'Owner account information and account settings.',
      activeNavSlug: 'profile',
      defaultTab: 'settings',
    },
    {
      slug: 'staff',
      label: 'Manager Accounts',
      icon: 'managers',
      description: 'Manager account list, invitations, and account management.',
      activeNavSlug: 'managers',
      defaultTab: 'list',
    },
  ],
};
