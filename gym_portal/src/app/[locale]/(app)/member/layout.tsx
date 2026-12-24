import { SignOutButton } from '@/features/auth';
import { defaultLocale, isLocale } from '@/shared/i18n/config';
import { getDictionary } from '@/shared/i18n/get-dictionary';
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
  const { locale: raw } = await params;
  const locale = isLocale(raw) ? raw : defaultLocale;
  const t = (await getDictionary(locale)).auth;
  // The proxy lets only a signed-in session whose role opens this portal through
  // (features/auth/lib/guard); the backend authorizes every request.
  return (
    <AppShell
      title="Member"
      basePath={`/${locale}/member`}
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
