import { AppShell, type NavItem } from '@/shared/layout/app-shell';

const nav: NavItem[] = [
  { href: 'dashboard', label: 'Dashboard' },
  { href: 'my-plans', label: 'My plans' },
  { href: 'workouts/log', label: 'Log workout' },
  { href: 'progress', label: 'Progress' },
  { href: 'membership', label: 'Membership' },
  { href: 'messages', label: 'Messages' },
  { href: 'chat', label: 'Gym assistant' },
];

export default async function MemberLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  // TODO: once auth is wired, redirect if !canAccessArea(user.role, 'member') (shared/lib/rbac).
  return (
    <AppShell title="Member" basePath={`/${locale}/member`} nav={nav}>
      {children}
    </AppShell>
  );
}
