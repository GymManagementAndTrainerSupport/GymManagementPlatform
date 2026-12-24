import { SignOutButton } from '@/features/auth';
import { defaultLocale, isLocale } from '@/shared/i18n/config';
import { getDictionary } from '@/shared/i18n/get-dictionary';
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
  const { locale: raw } = await params;
  const locale = isLocale(raw) ? raw : defaultLocale;
  const t = (await getDictionary(locale)).auth;
  // The proxy lets only a signed-in session whose role opens this portal through
  // (features/auth/lib/guard); the backend authorizes every request.
  return (
    <AppShell
      title="Gym owner"
      basePath={`/${locale}/owner`}
      nav={nav}
      footer={
        <SignOutButton
          locale={locale}
          label={t.signOut}
          className="w-full rounded px-2 py-1 text-left text-sm hover:bg-zinc-100 dark:hover:bg-zinc-900"
        />
      }
    >
      {children}
    </AppShell>
  );
}
