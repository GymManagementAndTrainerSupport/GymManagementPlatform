import { AppShell, type NavItem } from '@/shared/layout/app-shell';

const nav: NavItem[] = [
  { href: 'dashboard', label: 'Dashboard' },
  { href: 'members', label: 'Members' },
  { href: 'membership-plans', label: 'Membership plans' },
  { href: 'payments', label: 'Payments' },
  { href: 'attendance', label: 'Attendance' },
  { href: 'staff', label: 'Staff' },
  { href: 'trainers', label: 'Trainers' },
  { href: 'reports', label: 'Reports' },
  { href: 'assistant', label: 'AI assistant' },
  { href: 'knowledge-base', label: 'Knowledge base' },
  { href: 'settings', label: 'Settings' },
];

export default async function OwnerLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  // TODO: once auth is wired, redirect if !canAccessArea(user.role, 'owner') (shared/lib/rbac).
  return (
    <AppShell title="Gym owner" basePath={`/${locale}/owner`} nav={nav}>
      {children}
    </AppShell>
  );
}
