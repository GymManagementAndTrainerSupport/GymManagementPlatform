import { AppShell, type NavItem } from '@/shared/layout/app-shell';

const nav: NavItem[] = [
  { href: 'dashboard', label: 'Dashboard' },
  { href: 'clients', label: 'Clients' },
  { href: 'workout-plans', label: 'Workout plans' },
  { href: 'diet-plans', label: 'Diet plans' },
  { href: 'schedule', label: 'Schedule' },
  { href: 'messages', label: 'Messages' },
];

export default async function TrainerLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  // TODO: once auth is wired, redirect if !canAccessArea(user.role, 'trainer') (shared/lib/rbac).
  return (
    <AppShell title="Trainer" basePath={`/${locale}/trainer`} nav={nav}>
      {children}
    </AppShell>
  );
}
