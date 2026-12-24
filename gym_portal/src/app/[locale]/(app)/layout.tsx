// Logged-in area. The proxy requires a session before any of it renders (features/auth/lib/guard).
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
