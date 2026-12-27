import { portalTab, type PortalConfig } from '../portal-config-shared';

export const adminPortalConfig: PortalConfig = {
  area: 'admin',
  portalName: 'Admin Portal',
  roleLabel: 'Admin',
  accentLabel: 'Platform Administration',
  showNotifications: true,
  nav: [
    {
      slug: 'dashboard',
      label: 'Dashboard',
      icon: 'dashboard',
      description:
        'Your platform-wide administrative overview of gym counts, subscription summaries, and recent platform activity is coming soon.',
      sections: [
        'Platform Overview',
        'Gym Statistics',
        'Subscription Summaries',
        'Important Platform Activities',
      ],
    },
    {
      slug: 'gyms',
      label: 'Gyms',
      icon: 'gym',
      description:
        'Manage all registered gyms on the platform, review pending approvals, inspect details, and control gym status.',
      tabs: [
        portalTab(
          'all',
          'All Gyms',
          'gym',
          'Browse, search, and filter every registered gym tenant on the platform. Coming soon.'
        ),
        portalTab(
          'approvals',
          'Pending Approvals',
          'attendance',
          'Review incoming gym registrations, verify business details, and approve or reject applications. Coming soon.'
        ),
        portalTab(
          'details',
          'Gym Details',
          'voids',
          'Inspect gym profiles, branch counts, owner records, and verification history. Coming soon.'
        ),
        portalTab(
          'status',
          'Gym Status Management',
          'audit',
          'Activate, suspend, or reinstate gym accounts with full audit reasons. Coming soon.'
        ),
      ],
    },
    {
      slug: 'packages',
      label: 'Platform Packages',
      icon: 'subscription',
      description:
        'Configure platform subscription packages, branch/member/trainer limits, and AI feature quotas.',
      tabs: [
        portalTab(
          'list',
          'Platform Package List',
          'subscription',
          'View active and archived platform subscription tiers published on the pricing page. Coming soon.'
        ),
        portalTab(
          'config',
          'Package Configuration',
          'settings',
          'Create and update package pricing, billing cycles, and visibility. Coming soon.'
        ),
        portalTab(
          'limits',
          'Branch, Member & Trainer Limits',
          'limits',
          'Define maximum branch, member, and trainer allowances per package. Coming soon.'
        ),
        portalTab(
          'ai-allowances',
          'AI Feature & Usage Limits',
          'assistant',
          'Configure AI feature entitlements and monthly request quotas per platform package. Coming soon.'
        ),
      ],
    },
    {
      slug: 'subscriptions',
      label: 'Subscriptions & Payments',
      icon: 'payments',
      description:
        'Oversee gym platform subscriptions, inspect subscription lifecycles, and verify Chapa platform payments.',
      tabs: [
        portalTab(
          'list',
          'Gym Subscriptions',
          'memberships',
          'Monitor active, pending-payment, grace-period, and expired gym subscriptions. Coming soon.'
        ),
        portalTab(
          'details',
          'Subscription Details',
          'log',
          'Inspect individual gym subscription periods, package changes, and limit usage. Coming soon.'
        ),
        portalTab(
          'payments',
          'Platform Payments',
          'payments',
          'Track verified Chapa subscription payments and pending checkout references. Coming soon.'
        ),
        portalTab(
          'records',
          'Payment Records',
          'voids',
          'Audit full platform payment records and settlement history. Coming soon.'
        ),
      ],
    },
    {
      slug: 'reports',
      label: 'Platform Reports',
      icon: 'reports',
      description:
        'Analyze platform-wide gym growth, subscription performance, and resource usage across tenants.',
      tabs: [
        portalTab(
          'overview',
          'Platform-Level Reports',
          'reports',
          'Track overall tenant growth, approvals, and platform KPIs. Coming soon.'
        ),
        portalTab(
          'subscriptions',
          'Subscription Reports',
          'subscription',
          'Monitor package adoption, upgrades, renewals, and recurring revenue. Coming soon.'
        ),
        portalTab(
          'usage',
          'Platform Usage Reports',
          'limits',
          'Review platform-wide AI usage, member volume, and branch activity. Coming soon.'
        ),
      ],
    },
    {
      slug: 'audit-log',
      label: 'Audit Log',
      icon: 'audit',
      description:
        'Review platform-wide administrative audit records, gym approvals, and status changes. Coming soon.',
      sections: [
        'Administrative Actions',
        'Gym Approval & Status Events',
        'Package & Billing Audit',
      ],
    },
    {
      slug: 'profile',
      label: 'My Profile',
      icon: 'profile',
      description: 'Manage your platform administrator account details and personal settings.',
      tabs: [
        portalTab(
          'account',
          'Admin Account Information',
          'profile',
          'View and update your administrator identity and contact details. Coming soon.'
        ),
        portalTab(
          'settings',
          'Account Settings',
          'settings',
          'Configure password security and administrative portal preferences. Coming soon.'
        ),
      ],
    },
  ],
  aliases: [
    {
      slug: 'gym-approvals',
      label: 'Gyms',
      icon: 'attendance',
      description: 'All gyms, pending approvals, gym details, and status management.',
      activeNavSlug: 'gyms',
      defaultTab: 'approvals',
    },
    {
      slug: 'gym-details',
      label: 'Gyms',
      icon: 'voids',
      description: 'All gyms, pending approvals, gym details, and status management.',
      activeNavSlug: 'gyms',
      defaultTab: 'details',
    },
    {
      slug: 'gym-status',
      label: 'Gyms',
      icon: 'audit',
      description: 'All gyms, pending approvals, gym details, and status management.',
      activeNavSlug: 'gyms',
      defaultTab: 'status',
    },
    {
      slug: 'ai-limits',
      label: 'Platform Packages',
      icon: 'limits',
      description: 'Platform package list, configuration, resource limits, and AI allowances.',
      activeNavSlug: 'packages',
      defaultTab: 'ai-allowances',
    },
    {
      slug: 'subscription-details',
      label: 'Subscriptions & Payments',
      icon: 'log',
      description:
        'Gym subscriptions, subscription details, platform payments, and payment records.',
      activeNavSlug: 'subscriptions',
      defaultTab: 'details',
    },
    {
      slug: 'payments',
      label: 'Subscriptions & Payments',
      icon: 'payments',
      description:
        'Gym subscriptions, subscription details, platform payments, and payment records.',
      activeNavSlug: 'subscriptions',
      defaultTab: 'payments',
    },
    {
      slug: 'settings',
      label: 'My Profile',
      icon: 'settings',
      description: 'Admin account information and account settings.',
      activeNavSlug: 'profile',
      defaultTab: 'settings',
    },
  ],
};
