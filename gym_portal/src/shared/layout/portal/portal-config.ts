import type { Area } from '@/shared/lib/rbac';
import type { PortalIconName } from './portal-icons';

export type PortalTabDef = {
  id: string;
  label: string;
  icon: PortalIconName;
  description: string;
  highlights?: string[];
};

export type PortalNavItem = {
  slug: string;
  label: string;
  icon: PortalIconName;
  description: string;
  tabs?: PortalTabDef[];
  sections?: string[];
};

export type PortalAlias = {
  slug: string;
  label: string;
  icon: PortalIconName;
  description: string;
  activeNavSlug: string;
  tabs?: PortalTabDef[];
  sections?: string[];
  defaultTab?: string;
};

export type PortalConfig = {
  area: Area;
  portalName: string;
  roleLabel: string;
  accentLabel: string;
  nav: PortalNavItem[];
  aliases?: PortalAlias[];
  notificationsSlug?: string;
};

const tab = (
  id: string,
  label: string,
  icon: PortalIconName,
  description: string,
  highlights?: string[]
): PortalTabDef => ({
  id,
  label,
  icon,
  description,
  highlights,
});

export const PORTAL_CONFIGS: Record<Area, PortalConfig> = {
  member: {
    area: 'member',
    portalName: 'Member Portal',
    roleLabel: 'Member',
    accentLabel: 'Training & Membership',
    notificationsSlug: 'notifications',
    nav: [
      {
        slug: 'dashboard',
        label: 'Dashboard',
        icon: 'dashboard',
        description:
          'Your unified member home for membership status, recent check-ins, upcoming appointments, and notifications will be available here soon.',
        sections: [
          'Membership Status Summary',
          'Attendance Summary & Recent Check-ins (with Attendance History)',
          'Upcoming Appointments',
          'Recent Activities',
          'Important Notifications',
        ],
      },
      {
        slug: 'membership',
        label: 'My Membership',
        icon: 'memberships',
        description:
          'Access your active gym memberships, digital member card, QR check-in code, and renewal options in one place.',
        tabs: [
          tab(
            'details',
            'Membership Details',
            'memberships',
            'View your active plan, branch access coverage, validity dates, and membership status. Coming soon.'
          ),
          tab(
            'card',
            'Digital Member Card',
            'card',
            'Your digital member card with member code and branch eligibility is being prepared for easy front-desk verification.'
          ),
          tab(
            'qr',
            'QR Code',
            'card',
            'A rotating QR credential tied to your active membership for branch kiosk check-in will appear here soon.'
          ),
          tab(
            'renewal',
            'Membership Renewal',
            'progress',
            'Renew your active membership or switch plans directly from your portal. Coming soon.'
          ),
        ],
      },
      {
        slug: 'training',
        label: 'My Training',
        icon: 'workout',
        description:
          'Follow your assigned workout plans, log completed training sessions, and review your diet plans from one workspace.',
        tabs: [
          tab(
            'workout-plans',
            'Workout Plans',
            'workout',
            "We're preparing this feature to help you view and follow your personalized workout plans. It will be available soon."
          ),
          tab(
            'workout-logs',
            'Workout Logs',
            'log',
            'Log completed exercises, sets, reps, and session notes to track consistency over time. Coming soon.'
          ),
          tab(
            'diet-plans',
            'Diet Plans',
            'diet',
            'Access your coach-assigned meal plans, nutrition targets, and daily guidance here once available.'
          ),
        ],
      },
      {
        slug: 'progress',
        label: 'My Progress',
        icon: 'progress',
        description:
          'Track body measurements, visual progress charts, workout history, and AI progress insights over time.',
        tabs: [
          tab(
            'measurements',
            'Body Measurements',
            'fitness',
            'Record and review weight, body composition, and key body measurements. Coming soon.'
          ),
          tab(
            'charts',
            'Progress Charts',
            'reports',
            'Visualize strength, endurance, and measurement trends across weeks and months. Coming soon.'
          ),
          tab(
            'history',
            'Progress History',
            'log',
            'Browse your chronological log of recorded milestones and coach check-ins. Coming soon.'
          ),
          tab(
            'ai-insights',
            'AI Progress Insights',
            'assistant',
            'AI-generated summaries of your training adherence and progress trends, when enabled on your gym package. Coming soon.'
          ),
        ],
      },
      {
        slug: 'appointments',
        label: 'Appointments',
        icon: 'appointments',
        description:
          'Manage upcoming coaching sessions, review past appointments, and book new sessions with your trainer.',
        tabs: [
          tab(
            'upcoming',
            'Upcoming Appointments',
            'appointments',
            'See your confirmed coaching sessions and upcoming fitness assessments. Coming soon.'
          ),
          tab(
            'history',
            'Appointment History',
            'schedule',
            'Review completed and cancelled training sessions from previous weeks. Coming soon.'
          ),
          tab(
            'booking',
            'Session Details & Booking',
            'appointments',
            'Request or reschedule coaching appointments based on your trainer’s published availability. Coming soon.'
          ),
        ],
      },
      {
        slug: 'messages',
        label: 'Messages',
        icon: 'chat',
        description:
          'Direct messaging with your assigned trainer, conversation history, and session feedback threads are coming soon.',
        sections: ['Trainer Conversations', 'Conversation History', 'Message Details'],
      },
      {
        slug: 'assistant',
        label: 'AI Assistant',
        icon: 'assistant',
        description:
          'Get smart guidance through the Member Assistant chatbot and personalized training recommendations.',
        tabs: [
          tab(
            'chatbot',
            'Member Assistant',
            'assistant',
            'Ask questions about your plans, gym services, and training routines with AI assistance. Coming soon.'
          ),
          tab(
            'recommendations',
            'Recommendations',
            'recommendations',
            'Personalized workout, recovery, and habit recommendations tailored to your goals. Coming soon.'
          ),
        ],
      },
      {
        slug: 'payments',
        label: 'Payments',
        icon: 'payments',
        description:
          'Review your membership payment history, download official receipts, and check transaction status in one place.',
        tabs: [
          tab(
            'history',
            'Payment History',
            'payments',
            'Browse all membership transactions across cash and online checkout payments. Coming soon.'
          ),
          tab(
            'receipts',
            'Receipts',
            'voids',
            'View and download official itemized payment receipts for your records. Coming soon.'
          ),
          tab(
            'status',
            'Payment Details & Status',
            'memberships',
            'Inspect payment confirmations, pending settlements, and billing cycle details. Coming soon.'
          ),
        ],
      },
      {
        slug: 'notifications',
        label: 'Notifications',
        icon: 'notifications',
        description:
          'Stay updated on renewals, coaching sessions, and messages, and manage notification channels including Telegram.',
        tabs: [
          tab(
            'history',
            'Notification History',
            'notifications',
            'Review recent alerts, membership reminders, and trainer updates. Coming soon.'
          ),
          tab(
            'preferences',
            'Notification Preferences',
            'settings',
            'Choose which reminders and updates you want to receive and how they are delivered. Coming soon.'
          ),
          tab(
            'telegram',
            'Telegram Account Linking',
            'chat',
            'Link your Telegram account to receive gym reminders and updates when supported. Coming soon.'
          ),
        ],
      },
      {
        slug: 'profile',
        label: 'My Profile',
        icon: 'profile',
        description:
          'Manage your personal details, fitness profile, and account settings from one profile hub.',
        tabs: [
          tab(
            'personal',
            'Personal Information',
            'profile',
            'Review and update your name, phone number, email address, and emergency contacts. Coming soon.'
          ),
          tab(
            'fitness',
            'Fitness Profile',
            'fitness',
            'Update your fitness goals, experience level, and training notes for your coach. Coming soon.'
          ),
          tab(
            'settings',
            'Account Settings',
            'settings',
            'Manage password security, language preference, and portal preferences. Coming soon.'
          ),
        ],
      },
    ],
    aliases: [
      {
        slug: 'attendance',
        label: 'Attendance History',
        icon: 'attendance',
        description:
          'Your detailed branch check-in history and attendance summary are being prepared and will be accessible from your Dashboard.',
        activeNavSlug: 'dashboard',
        sections: ['Attendance Summary', 'Branch Check-in History'],
      },
      {
        slug: 'memberships',
        label: 'My Membership',
        icon: 'memberships',
        description:
          'Access your active gym memberships, digital member card, QR check-in code, and renewal options in one place.',
        activeNavSlug: 'membership',
        defaultTab: 'details',
      },
      {
        slug: 'member-card',
        label: 'My Membership',
        icon: 'card',
        description:
          'Your digital member card and rotating QR check-in pass belong to your membership experience.',
        activeNavSlug: 'membership',
        defaultTab: 'card',
      },
      {
        slug: 'workout-plans',
        label: 'My Training',
        icon: 'workout',
        description: 'Access your personalized workout plans, workout logs, and diet plans.',
        activeNavSlug: 'training',
        defaultTab: 'workout-plans',
      },
      {
        slug: 'workouts/log',
        label: 'My Training',
        icon: 'log',
        description: 'Access your personalized workout plans, workout logs, and diet plans.',
        activeNavSlug: 'training',
        defaultTab: 'workout-logs',
      },
      {
        slug: 'diet-plans',
        label: 'My Training',
        icon: 'diet',
        description: 'Access your personalized workout plans, workout logs, and diet plans.',
        activeNavSlug: 'training',
        defaultTab: 'diet-plans',
      },
      {
        slug: 'my-plans',
        label: 'My Training',
        icon: 'workout',
        description: 'Access your personalized workout plans, workout logs, and diet plans.',
        activeNavSlug: 'training',
        defaultTab: 'workout-plans',
      },
      {
        slug: 'chat',
        label: 'AI Assistant',
        icon: 'assistant',
        description: 'Member Assistant chatbot and personalized recommendations.',
        activeNavSlug: 'assistant',
        defaultTab: 'chatbot',
      },
      {
        slug: 'recommendations',
        label: 'AI Assistant',
        icon: 'recommendations',
        description: 'Member Assistant chatbot and personalized recommendations.',
        activeNavSlug: 'assistant',
        defaultTab: 'recommendations',
      },
      {
        slug: 'fitness-profile',
        label: 'My Profile',
        icon: 'fitness',
        description: 'Personal information, fitness profile, and account settings.',
        activeNavSlug: 'profile',
        defaultTab: 'fitness',
      },
      {
        slug: 'settings',
        label: 'My Profile',
        icon: 'settings',
        description: 'Personal information, fitness profile, and account settings.',
        activeNavSlug: 'profile',
        defaultTab: 'settings',
      },
    ],
  },

  owner: {
    area: 'owner',
    portalName: 'Owner Portal',
    roleLabel: 'Owner',
    accentLabel: 'Business Governance',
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
          tab(
            'performance',
            'Performance Reports',
            'reports',
            'Analyze branch growth, retention trends, and overall business KPIs. Coming soon.'
          ),
          tab(
            'financial',
            'Financial Reports',
            'payments',
            'Track revenue summaries, payment channel breakdowns, and net collections. Coming soon.'
          ),
          tab(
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
          tab(
            'package',
            'Current Platform Package',
            'subscription',
            'Inspect your active platform package tier, branch allowance, member/trainer limits, and AI quotas. Coming soon.'
          ),
          tab(
            'status',
            'Subscription Status & Details',
            'audit',
            'View renewal dates, subscription status, and upgrade or renewal options. Coming soon.'
          ),
          tab(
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
          tab(
            'list',
            'Manager Account List',
            'managers',
            'View active and pending manager accounts assigned to your gym. Coming soon.'
          ),
          tab(
            'invitations',
            'Manager Invitations',
            'registration',
            'Send invitations and manage onboarding status for new gym managers. Coming soon.'
          ),
          tab(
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
          tab(
            'info',
            'Owner Account Information',
            'profile',
            'View and update your personal contact information as the gym owner. Coming soon.'
          ),
          tab(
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
  },

  manager: {
    area: 'manager',
    portalName: 'Manager Portal',
    roleLabel: 'Manager',
    accentLabel: 'Gym Operations',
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
          tab(
            'directory',
            'Member Directory',
            'managers',
            'Search and inspect member records and current membership statuses across branches. Coming soon.'
          ),
          tab(
            'registration',
            'Member Registration',
            'registration',
            'Register new gym members and review onboarding records. Coming soon.'
          ),
          tab(
            'memberships',
            'Memberships & Renewals',
            'memberships',
            'Manage active member subscriptions, freezes, and membership renewals. Coming soon.'
          ),
          tab(
            'cancellations',
            'Cancellations',
            'cancellations',
            'Review cancellation requests, record reasons, and finalize terminations. Coming soon.'
          ),
          tab(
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
          tab(
            'receptionists',
            'Receptionists',
            'staff',
            'Create and manage front-desk receptionist accounts and branch assignments. Coming soon.'
          ),
          tab(
            'trainers',
            'Trainers',
            'workout',
            'Onboard trainer accounts and manage active coaching access across branches. Coming soon.'
          ),
          tab(
            'assignments',
            'Trainer Assignments',
            'managers',
            'Assign members to trainers and balance coaching workloads cleanly. Coming soon.'
          ),
          tab(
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
          tab(
            'list',
            'Plan List',
            'memberships',
            'Review all active and draft membership plans offered by your gym. Coming soon.'
          ),
          tab(
            'editor',
            'Create & Edit Plans',
            'log',
            'Create new membership tiers, set durations, and define branch eligibility. Coming soon.'
          ),
          tab(
            'pricing',
            'Monthly & Yearly Pricing',
            'payments',
            'Manage transparent monthly, quarterly, and annual plan pricing. Coming soon.'
          ),
          tab(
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
          tab(
            'list',
            'Branches',
            'branches',
            'Manage branch addresses, map coordinates, and branch contact information. Coming soon.'
          ),
          tab(
            'hours',
            'Opening Hours',
            'schedule',
            'Set weekly opening schedules and holiday hours for each branch. Coming soon.'
          ),
          tab(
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
          tab(
            'overview',
            'Appointment Overview',
            'appointments',
            'View scheduled trainer-member appointments across your gym. Coming soon.'
          ),
          tab(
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
          tab(
            'records',
            'Payment Records',
            'payments',
            'Review all member payments, transaction details, and settlement statuses. Coming soon.'
          ),
          tab(
            'channels',
            'Cash & Online Payments',
            'memberships',
            'Filter and reconcile front-desk cash payments alongside Chapa online payments. Coming soon.'
          ),
          tab(
            'voids',
            'Payment Voids',
            'cancellations',
            'Review and authorize payment void requests with full audit tracking. Coming soon.'
          ),
          tab(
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
          tab(
            'public-profile',
            'Public Profile',
            'publicProfile',
            'Edit your gym’s public story, gallery, services, and published listing details. Coming soon.'
          ),
          tab(
            'branding',
            'Branding',
            'branding',
            'Select your gym website template and customize brand accent colors. Coming soon.'
          ),
          tab(
            'policies',
            'Policies',
            'audit',
            'Publish gym rules, membership policies, and cancellation terms. Coming soon.'
          ),
          tab(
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
          tab(
            'operational',
            'Operational Reports',
            'reports',
            'Monitor daily gym operations, inquiries, and branch utilization. Coming soon.'
          ),
          tab(
            'membership',
            'Membership Reports',
            'memberships',
            'Track new sign-ups, renewals, expirations, and cancellations. Coming soon.'
          ),
          tab(
            'attendance',
            'Attendance Reports',
            'attendance',
            'Analyze peak check-in hours and visit patterns by branch. Coming soon.'
          ),
          tab(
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
          tab(
            'general',
            'General Configuration',
            'settings',
            'Manage core gym configuration, check-in rules, and branch defaults. Coming soon.'
          ),
          tab(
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
  },

  desk: {
    area: 'desk',
    portalName: 'Receptionist Portal',
    roleLabel: 'Receptionist',
    accentLabel: 'Front Desk',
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
          tab(
            'directory',
            'Member Directory',
            'managers',
            'Search members by name, phone number, or member code. Coming soon.'
          ),
          tab(
            'details',
            'Member Details',
            'profile',
            'View member contact details, home branch, and assigned trainer. Coming soon.'
          ),
          tab(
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
          tab(
            'manual',
            'Manual Check-in',
            'card',
            'Check members in manually by member code or phone when QR scanning is unavailable. Coming soon.'
          ),
          tab(
            'feed',
            'Recent Attendance Feed',
            'attendance',
            'Watch live branch arrivals and verify entry status in real time. Coming soon.'
          ),
          tab(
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
          tab(
            'sell',
            'Sell Membership',
            'memberships',
            'Sell a new membership plan to an existing member at the front desk. Coming soon.'
          ),
          tab(
            'renew',
            'Renew Membership',
            'progress',
            'Renew expiring or lapsed member subscriptions quickly. Coming soon.'
          ),
          tab(
            'cash',
            'Cash Payments',
            'payments',
            'Record verified front-desk cash payments and link them to memberships. Coming soon.'
          ),
          tab(
            'records',
            'Payment Records',
            'log',
            'Review daily front-desk payment transactions and statuses. Coming soon.'
          ),
          tab(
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
          tab(
            'overview',
            'Appointment Overview',
            'appointments',
            'View upcoming trainer-member appointments at your branch. Coming soon.'
          ),
          tab(
            'booking',
            'Appointment Booking',
            'schedule',
            'Book consultations or coaching sessions on behalf of members. Coming soon.'
          ),
          tab(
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
          tab(
            'expiring',
            'Expiring Memberships',
            'schedule',
            'See memberships expiring soon so receptionists can reach out proactively. Coming soon.'
          ),
          tab(
            'list',
            'Follow-up List',
            'notifications',
            'Track scheduled calls and member check-ins assigned to the front desk. Coming soon.'
          ),
          tab(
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
          tab(
            'plans',
            'Available Membership Plans',
            'memberships',
            'Compare active membership plans, pricing, and branch coverage rules for walk-in visitors. Coming soon.'
          ),
          tab(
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
          tab(
            'info',
            'Receptionist Profile',
            'profile',
            'Review your receptionist account details and assigned gym branch. Coming soon.'
          ),
          tab(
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
  },

  trainer: {
    area: 'trainer',
    portalName: 'Trainer Portal',
    roleLabel: 'Trainer',
    accentLabel: 'Coaching Workspace',
    nav: [
      {
        slug: 'dashboard',
        label: 'Dashboard',
        icon: 'dashboard',
        description:
          'Your coaching overview for assigned members, upcoming appointments, pending workout plan reviews, and follow-ups is coming soon.',
        sections: [
          'Assigned Member Summary',
          'Upcoming Appointments',
          'Pending Workout Plan Reviews',
          'Important Follow-ups',
        ],
      },
      {
        slug: 'members',
        label: 'My Members',
        icon: 'managers',
        description:
          'Access your assigned member directory, individual member profiles, and fitness baselines.',
        tabs: [
          tab(
            'directory',
            'Assigned Member Directory',
            'managers',
            'Browse and search the gym members currently assigned to you. Coming soon.'
          ),
          tab(
            'details',
            'Member Details',
            'profile',
            'Review member contact details, active plans, and coaching status. Coming soon.'
          ),
          tab(
            'fitness-profile',
            'Member Fitness Profile',
            'fitness',
            'Inspect member goals, health notes, and training history before building plans. Coming soon.'
          ),
        ],
      },
      {
        slug: 'training-plans',
        label: 'Training Plans',
        icon: 'workout',
        description:
          'Create, customize, generate with AI, and review workout plans. AI-generated plans remain drafts until approved by you.',
        tabs: [
          tab(
            'plans',
            'Workout Plans',
            'workout',
            'Manage active and archived workout plans assigned to your members. Coming soon.'
          ),
          tab(
            'editor',
            'Create / Edit Plan',
            'log',
            'Build structured workout splits, exercises, sets, reps, and weekly progressions. Coming soon.'
          ),
          tab(
            'ai-generator',
            'AI Workout Plan Generator',
            'assistant',
            'Generate personalized workout plan drafts tailored to member goals and branch equipment. Coming soon.'
          ),
          tab(
            'draft-review',
            'AI Draft Review',
            'attendance',
            'Review, edit, and explicitly approve AI-generated workout drafts before they become visible to members. Coming soon.'
          ),
        ],
      },
      {
        slug: 'diet-plans',
        label: 'Diet Plans',
        icon: 'diet',
        description:
          'Build structured nutrition programs, edit meal plans, and draft plans with AI assistance.',
        tabs: [
          tab(
            'list',
            'Diet Plan List',
            'diet',
            'View active and draft diet plans across your assigned members. Coming soon.'
          ),
          tab(
            'editor',
            'Create / Edit Diet Plan',
            'log',
            'Configure meal breakdowns, calorie targets, and macro guidance. Coming soon.'
          ),
          tab(
            'ai-generator',
            'AI Diet Plan Generator',
            'assistant',
            'Generate AI nutrition plan drafts for trainer review before publishing. Coming soon.'
          ),
        ],
      },
      {
        slug: 'progress',
        label: 'Member Progress',
        icon: 'progress',
        description:
          'Review client body measurements, progress charts, training history, and AI progress insights.',
        tabs: [
          tab(
            'measurements',
            'Body Measurements',
            'fitness',
            'Track client weight and body measurement updates over time. Coming soon.'
          ),
          tab(
            'charts',
            'Progress Charts',
            'reports',
            'Visualize client workout adherence and strength progression. Coming soon.'
          ),
          tab(
            'history',
            'Progress History',
            'log',
            'Inspect chronological workout logs and milestone entries per member. Coming soon.'
          ),
          tab(
            'ai-insights',
            'AI Progress Insights',
            'assistant',
            'Surface AI-assisted coaching insights on client plateaus and adherence. Coming soon.'
          ),
        ],
      },
      {
        slug: 'schedule',
        label: 'Schedule & Appointments',
        icon: 'schedule',
        description:
          'Set your weekly coaching availability, schedule training sessions, and manage appointments.',
        tabs: [
          tab(
            'availability',
            'My Availability',
            'attendance',
            'Define your weekly coaching hours and block out unavailable time slots. Coming soon.'
          ),
          tab(
            'sessions',
            'Session Scheduling',
            'schedule',
            'Plan recurring training sessions and coaching blocks. Coming soon.'
          ),
          tab(
            'appointments',
            'Appointments',
            'appointments',
            'Confirm, reschedule, and track upcoming one-on-one client appointments. Coming soon.'
          ),
        ],
      },
      {
        slug: 'notes-followups',
        label: 'Client Notes & Follow-ups',
        icon: 'log',
        description:
          'Maintain private coaching notes, schedule follow-up reminders, and review follow-up history.',
        tabs: [
          tab(
            'notes',
            'Client Notes',
            'voids',
            'Record form observations, session notes, and coaching context per member. Coming soon.'
          ),
          tab(
            'reminders',
            'Follow-up Reminders',
            'notifications',
            'Track upcoming check-ins and pending member follow-ups. Coming soon.'
          ),
          tab(
            'history',
            'Follow-up History',
            'schedule',
            'Review completed follow-ups and past coaching outreach. Coming soon.'
          ),
        ],
      },
      {
        slug: 'messages',
        label: 'Messages',
        icon: 'chat',
        description:
          'Direct trainer-member messaging and conversation history for ongoing coaching support. Coming soon.',
        sections: ['Trainer-Member Conversations', 'Conversation History'],
      },
      {
        slug: 'profile',
        label: 'My Profile',
        icon: 'profile',
        description:
          'Manage your trainer account details, public directory profile, and portal settings.',
        tabs: [
          tab(
            'info',
            'Trainer Profile',
            'profile',
            'Manage your personal trainer account information and gym associations. Coming soon.'
          ),
          tab(
            'public-profile',
            'Public Profile Information',
            'publicProfile',
            'Review and update your bio, specialties, certifications, and languages for public discovery. Coming soon.'
          ),
          tab(
            'settings',
            'Account Settings',
            'settings',
            'Manage security, notifications, and coaching portal preferences. Coming soon.'
          ),
        ],
      },
    ],
    aliases: [
      {
        slug: 'training-plans/generate',
        label: 'AI Workout Plan Generator',
        icon: 'assistant',
        description: 'Draft a workout plan with AI from the member’s profile, equipment and your constraints.',
        activeNavSlug: 'training-plans',
      },
      {
        slug: 'training-plans/ai-drafts',
        label: 'AI Draft Review',
        icon: 'assistant',
        description: 'Review, edit, approve or reject AI-generated workout drafts.',
        activeNavSlug: 'training-plans',
      },
      {
        slug: 'training-plans/new',
        label: 'Create Workout Plan',
        icon: 'workout',
        description: 'Build a workout plan for one of your assigned members.',
        activeNavSlug: 'training-plans',
      },
      {
        slug: 'diet-plans/generate',
        label: 'Generate Diet Plan with AI',
        icon: 'assistant',
        description:
          'Draft a nutrition plan with AI from the member’s profile, dietary notes and your preferences.',
        activeNavSlug: 'diet-plans',
      },
      {
        slug: 'diet-plans/new',
        label: 'Create Diet Plan',
        icon: 'diet',
        description: 'Create a nutrition plan for one of your assigned members.',
        activeNavSlug: 'diet-plans',
      },
      {
        slug: 'notes-followups/notes/new',
        label: 'New Client Note',
        icon: 'voids',
        description: 'Write a private coaching observation for an assigned member.',
        activeNavSlug: 'notes-followups',
      },
      {
        slug: 'clients',
        label: 'My Members',
        icon: 'managers',
        description: 'Assigned member directory, member details, and fitness profiles.',
        activeNavSlug: 'members',
        defaultTab: 'directory',
      },
      {
        slug: 'workout-plans',
        label: 'Training Plans',
        icon: 'workout',
        description: 'Workout plans, plan editor, AI generator, and AI draft review.',
        activeNavSlug: 'training-plans',
        defaultTab: 'plans',
      },
      {
        slug: 'ai-workout-generator',
        label: 'Training Plans',
        icon: 'assistant',
        description: 'Workout plans, plan editor, AI generator, and AI draft review.',
        activeNavSlug: 'training-plans',
        defaultTab: 'ai-generator',
      },
      {
        slug: 'ai-draft-review',
        label: 'Training Plans',
        icon: 'attendance',
        description: 'Workout plans, plan editor, AI generator, and AI draft review.',
        activeNavSlug: 'training-plans',
        defaultTab: 'draft-review',
      },
      {
        slug: 'ai-diet-generator',
        label: 'Diet Plans',
        icon: 'assistant',
        description: 'Diet plan list, editor, and AI diet plan generator.',
        activeNavSlug: 'diet-plans',
        defaultTab: 'ai-generator',
      },
      {
        slug: 'progress-insights',
        label: 'Member Progress',
        icon: 'progress',
        description: 'Body measurements, charts, history, and AI progress insights.',
        activeNavSlug: 'progress',
        defaultTab: 'ai-insights',
      },
      {
        slug: 'availability',
        label: 'Schedule & Appointments',
        icon: 'attendance',
        description: 'My availability, session scheduling, and appointments.',
        activeNavSlug: 'schedule',
        defaultTab: 'availability',
      },
      {
        slug: 'appointments',
        label: 'Schedule & Appointments',
        icon: 'appointments',
        description: 'My availability, session scheduling, and appointments.',
        activeNavSlug: 'schedule',
        defaultTab: 'appointments',
      },
      {
        slug: 'client-notes',
        label: 'Client Notes & Follow-ups',
        icon: 'voids',
        description: 'Client notes, follow-up reminders, and follow-up history.',
        activeNavSlug: 'notes-followups',
        defaultTab: 'notes',
      },
      {
        slug: 'follow-ups',
        label: 'Client Notes & Follow-ups',
        icon: 'notifications',
        description: 'Client notes, follow-up reminders, and follow-up history.',
        activeNavSlug: 'notes-followups',
        defaultTab: 'reminders',
      },
      {
        slug: 'public-profile',
        label: 'My Profile',
        icon: 'publicProfile',
        description: 'Trainer profile, public profile information, and account settings.',
        activeNavSlug: 'profile',
        defaultTab: 'public-profile',
      },
      {
        slug: 'settings',
        label: 'My Profile',
        icon: 'settings',
        description: 'Trainer profile, public profile information, and account settings.',
        activeNavSlug: 'profile',
        defaultTab: 'settings',
      },
    ],
  },

  admin: {
    area: 'admin',
    portalName: 'Admin Portal',
    roleLabel: 'Admin',
    accentLabel: 'Platform Administration',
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
          tab(
            'all',
            'All Gyms',
            'gym',
            'Browse, search, and filter every registered gym tenant on the platform. Coming soon.'
          ),
          tab(
            'approvals',
            'Pending Approvals',
            'attendance',
            'Review incoming gym registrations, verify business details, and approve or reject applications. Coming soon.'
          ),
          tab(
            'details',
            'Gym Details',
            'voids',
            'Inspect gym profiles, branch counts, owner records, and verification history. Coming soon.'
          ),
          tab(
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
          tab(
            'list',
            'Platform Package List',
            'subscription',
            'View active and archived platform subscription tiers published on the pricing page. Coming soon.'
          ),
          tab(
            'config',
            'Package Configuration',
            'settings',
            'Create and update package pricing, billing cycles, and visibility. Coming soon.'
          ),
          tab(
            'limits',
            'Branch, Member & Trainer Limits',
            'limits',
            'Define maximum branch, member, and trainer allowances per package. Coming soon.'
          ),
          tab(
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
          tab(
            'list',
            'Gym Subscriptions',
            'memberships',
            'Monitor active, pending-payment, grace-period, and expired gym subscriptions. Coming soon.'
          ),
          tab(
            'details',
            'Subscription Details',
            'log',
            'Inspect individual gym subscription periods, package changes, and limit usage. Coming soon.'
          ),
          tab(
            'payments',
            'Platform Payments',
            'payments',
            'Track verified Chapa subscription payments and pending checkout references. Coming soon.'
          ),
          tab(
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
          tab(
            'overview',
            'Platform-Level Reports',
            'reports',
            'Track overall tenant growth, approvals, and platform KPIs. Coming soon.'
          ),
          tab(
            'subscriptions',
            'Subscription Reports',
            'subscription',
            'Monitor package adoption, upgrades, renewals, and recurring revenue. Coming soon.'
          ),
          tab(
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
        sections: ['Administrative Actions', 'Gym Approval & Status Events', 'Package & Billing Audit'],
      },
      {
        slug: 'profile',
        label: 'My Profile',
        icon: 'profile',
        description:
          'Manage your platform administrator account details and personal settings.',
        tabs: [
          tab(
            'account',
            'Admin Account Information',
            'profile',
            'View and update your administrator identity and contact details. Coming soon.'
          ),
          tab(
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
        description: 'Gym subscriptions, subscription details, platform payments, and payment records.',
        activeNavSlug: 'subscriptions',
        defaultTab: 'details',
      },
      {
        slug: 'payments',
        label: 'Subscriptions & Payments',
        icon: 'payments',
        description: 'Gym subscriptions, subscription details, platform payments, and payment records.',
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
  },
};

export type ResolvedPortalRoute = {
  slug: string;
  label: string;
  icon: PortalIconName;
  description: string;
  activeNavSlug: string;
  isDashboard: boolean;
  tabs?: PortalTabDef[];
  sections?: string[];
  defaultTab?: string;
};

/**
 * Resolves a relative portal slug (e.g. `training`, `workouts/log`, `members/123`)
 * against the portal's registered consolidated navigation items and legacy aliases.
 */
export function resolvePortalRoute(area: Area, rawSlug: string): ResolvedPortalRoute | null {
  const config = PORTAL_CONFIGS[area];
  const normalized = rawSlug.replace(/^\/+|\/+$/g, '') || 'dashboard';

  const exact = config.nav.find((navItem) => navItem.slug === normalized);
  if (exact) {
    return {
      slug: exact.slug,
      label: exact.label,
      icon: exact.icon,
      description: exact.description,
      activeNavSlug: exact.slug,
      isDashboard: exact.slug === 'dashboard',
      tabs: exact.tabs,
      sections: exact.sections,
      defaultTab: exact.tabs?.[0]?.id,
    };
  }

  const alias = config.aliases?.find((entry) => entry.slug === normalized);
  if (alias) {
    const parentNav = config.nav.find((navItem) => navItem.slug === alias.activeNavSlug);
    return {
      slug: alias.slug,
      label: alias.label,
      icon: alias.icon,
      description: alias.description,
      activeNavSlug: alias.activeNavSlug,
      isDashboard: alias.activeNavSlug === 'dashboard' && alias.slug === 'dashboard',
      tabs: alias.tabs ?? parentNav?.tabs,
      sections: alias.sections ?? (alias.tabs || parentNav?.tabs ? undefined : parentNav?.sections),
      defaultTab: alias.defaultTab ?? alias.tabs?.[0]?.id ?? parentNav?.tabs?.[0]?.id,
    };
  }

  // Support nested detail sub-routes under existing nav roots (e.g. members/42, gyms/123)
  const parentMatch = config.nav.find((navItem) => normalized.startsWith(`${navItem.slug}/`));
  if (parentMatch) {
    return {
      slug: normalized,
      label: `${parentMatch.label} Details`,
      icon: parentMatch.icon,
      description: `Detailed view for ${parentMatch.label.toLowerCase()} is being prepared and will be available soon.`,
      activeNavSlug: parentMatch.slug,
      isDashboard: false,
      sections: parentMatch.sections,
    };
  }

  // Support nested detail sub-routes under legacy aliases (e.g. clients/42, workout-plans/7)
  const aliasPrefixMatch = config.aliases?.find((entry) => normalized.startsWith(`${entry.slug}/`));
  if (aliasPrefixMatch) {
    return {
      slug: normalized,
      label: `${aliasPrefixMatch.label} Details`,
      icon: aliasPrefixMatch.icon,
      description: `Detailed view for ${aliasPrefixMatch.label.toLowerCase()} is being prepared and will be available soon.`,
      activeNavSlug: aliasPrefixMatch.activeNavSlug,
      isDashboard: false,
    };
  }

  return null;
}

/**
 * Resolves the active route from a full URL pathname (e.g. `/en/member/training`).
 */
export function resolvePortalRouteFromPathname(
  area: Area,
  pathname: string
): ResolvedPortalRoute | null {
  const segments = pathname.split('/').filter(Boolean);
  const areaIndex = segments.indexOf(area);
  if (areaIndex === -1) return null;
  const relative = segments.slice(areaIndex + 1).join('/');
  return resolvePortalRoute(area, relative || 'dashboard');
}
