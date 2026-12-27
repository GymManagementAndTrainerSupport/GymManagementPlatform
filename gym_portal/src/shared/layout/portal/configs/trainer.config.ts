import { portalTab, type PortalConfig } from '../portal-config-shared';

export const trainerPortalConfig: PortalConfig = {
  area: 'trainer',
  portalName: 'Trainer Portal',
  roleLabel: 'Trainer',
  accentLabel: 'Coaching Workspace',
  showNotifications: true,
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
        portalTab(
          'directory',
          'Assigned Member Directory',
          'managers',
          'Browse and search the gym members currently assigned to you. Coming soon.'
        ),
        portalTab(
          'details',
          'Member Details',
          'profile',
          'Review member contact details, active plans, and coaching status. Coming soon.'
        ),
        portalTab(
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
        portalTab(
          'plans',
          'Workout Plans',
          'workout',
          'Manage active and archived workout plans assigned to your members. Coming soon.'
        ),
        portalTab(
          'editor',
          'Create / Edit Plan',
          'log',
          'Build structured workout splits, exercises, sets, reps, and weekly progressions. Coming soon.'
        ),
        portalTab(
          'ai-generator',
          'AI Workout Plan Generator',
          'assistant',
          'Generate personalized workout plan drafts tailored to member goals and branch equipment. Coming soon.'
        ),
        portalTab(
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
        portalTab(
          'list',
          'Diet Plan List',
          'diet',
          'View active and draft diet plans across your assigned members. Coming soon.'
        ),
        portalTab(
          'editor',
          'Create / Edit Diet Plan',
          'log',
          'Configure meal breakdowns, calorie targets, and macro guidance. Coming soon.'
        ),
        portalTab(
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
        portalTab(
          'measurements',
          'Body Measurements',
          'fitness',
          'Track client weight and body measurement updates over time. Coming soon.'
        ),
        portalTab(
          'charts',
          'Progress Charts',
          'reports',
          'Visualize client workout adherence and strength progression. Coming soon.'
        ),
        portalTab(
          'history',
          'Progress History',
          'log',
          'Inspect chronological workout logs and milestone entries per member. Coming soon.'
        ),
        portalTab(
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
        portalTab(
          'availability',
          'My Availability',
          'attendance',
          'Define your weekly coaching hours and block out unavailable time slots. Coming soon.'
        ),
        portalTab(
          'sessions',
          'Session Scheduling',
          'schedule',
          'Plan recurring training sessions and coaching blocks. Coming soon.'
        ),
        portalTab(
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
        portalTab(
          'notes',
          'Client Notes',
          'voids',
          'Record form observations, session notes, and coaching context per member. Coming soon.'
        ),
        portalTab(
          'reminders',
          'Follow-up Reminders',
          'notifications',
          'Track upcoming check-ins and pending member follow-ups. Coming soon.'
        ),
        portalTab(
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
        'Direct trainer-member conversations and message history for ongoing coaching support.',
      sections: ['Trainer-Member Conversations', 'Conversation History'],
    },
  ],
  aliases: [
    {
      slug: 'profile',
      label: 'My Profile',
      icon: 'profile',
      description:
        'Manage your personal details, professional profile, photo, coaching availability, and account security.',
      activeNavSlug: 'profile',
    },
    {
      slug: 'training-plans/generate',
      label: 'AI Workout Plan Generator',
      icon: 'assistant',
      description:
        'Draft a workout plan with AI from the member’s profile, equipment and your constraints.',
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
};
