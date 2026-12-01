import Link from 'next/link';

export type NavItem = { href: string; label: string };

// Sidebar + content frame used by every role area (owner, trainer, member).
// Each role passes its own nav items; this component knows nothing about roles.
export function AppShell({
  title,
  basePath,
  nav,
  children,
}: {
  title: string;
  basePath: string;
  nav: NavItem[];
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-1">
      <aside className="w-56 shrink-0 border-r border-zinc-200 p-4 dark:border-zinc-800">
        <p className="mb-4 font-semibold">{title}</p>
        <nav className="flex flex-col gap-1 text-sm">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={`${basePath}/${item.href}`}
              className="rounded px-2 py-1 hover:bg-zinc-100 dark:hover:bg-zinc-900"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </aside>
      <main className="flex-1">{children}</main>
    </div>
  );
}
