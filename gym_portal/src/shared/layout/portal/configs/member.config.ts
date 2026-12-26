import { portalTab, type PortalConfig } from '../portal-config-shared';

export const memberPortalConfig: PortalConfig = {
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
        portalTab(
          'details',
          'Membership Details',
          'memberships',
          'View your active plan, branch access coverage, validity dates, and membership status. Coming soon.'
        ),
        portalTab(
          'card',
          'Digital Member Card',
          'card',
          'Your digital member card with member code and branch eligibility is being prepared for easy front-desk verification.'
        ),
        portalTab(
          'qr',
          'QR Code',
          'card',
          'A rotating QR credential tied to your active membership for branch kiosk check-in will appear here soon.'
        ),
        portalTab(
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
        portalTab(
          'workout-plans',
          'Workout Plans',
          'workout',
          "We're preparing this feature to help you view and follow your personalized workout plans. It will be available soon."
        ),
        portalTab(
          'workout-logs',
          'Workout Logs',
          'log',
          'Log completed exercises, sets, reps, and session notes to track consistency over time. Coming soon.'
        ),
        portalTab(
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
        portalTab(
          'measurements',
          'Body Measurements',
          'fitness',
          'Record and review weight, body composition, and key body measurements. Coming soon.'
        ),
        portalTab(
          'charts',
          'Progress Charts',
          'reports',
          'Visualize strength, endurance, and measurement trends across weeks and months. Coming soon.'
        ),
        portalTab(
          'history',
          'Progress History',
          'log',
          'Browse your chronological log of recorded milestones and coach check-ins. Coming soon.'
        ),
        portalTab(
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
        portalTab(
          'upcoming',
          'Upcoming Appointments',
          'appointments',
          'See your confirmed coaching sessions and upcoming fitness assessments. Coming soon.'
        ),
        portalTab(
          'history',
          'Appointment History',
          'schedule',
          'Review completed and cancelled training sessions from previous weeks. Coming soon.'
        ),
        portalTab(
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
        portalTab(
          'chatbot',
          'Member Assistant',
          'assistant',
          'Ask questions about your plans, gym services, and training routines with AI assistance. Coming soon.'
        ),
        portalTab(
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
        portalTab(
          'history',
          'Payment History',
          'payments',
          'Browse all membership transactions across cash and online checkout payments. Coming soon.'
        ),
        portalTab(
          'receipts',
          'Receipts',
          'voids',
          'View and download official itemized payment receipts for your records. Coming soon.'
        ),
        portalTab(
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
        portalTab(
          'history',
          'Notification History',
          'notifications',
          'Review recent alerts, membership reminders, and trainer updates. Coming soon.'
        ),
        portalTab(
          'preferences',
          'Notification Preferences',
          'settings',
          'Choose which reminders and updates you want to receive and how they are delivered. Coming soon.'
        ),
        portalTab(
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
        portalTab(
          'personal',
          'Personal Information',
          'profile',
          'Review and update your name, phone number, email address, and emergency contacts. Coming soon.'
        ),
        portalTab(
          'fitness',
          'Fitness Profile',
          'fitness',
          'Update your fitness goals, experience level, and training notes for your coach. Coming soon.'
        ),
        portalTab(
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
      slug: 'assistant/adaptive-training',
      label: 'Workout Advice',
      icon: 'recommendations',
      description: 'Personalized workout advice and trainer plan-change suggestions.',
      activeNavSlug: 'assistant',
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
};
