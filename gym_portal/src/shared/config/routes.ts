// Public website routes (without the locale prefix). Build links with `localizedPath`.
export const publicRoutes = {
  home: '/',
  gyms: '/gyms',
  gymDetails: (slug: string) => `/gyms/${encodeURIComponent(slug)}`,
  trainers: '/trainers',
  trainerDetails: (slug: string) => `/trainers/${encodeURIComponent(slug)}`,
  pricing: '/pricing',
  registerGym: '/register-gym',
  login: '/login',
} as const;

// Sign-in and password recovery (without the locale prefix), see features/auth.
export const authRoutes = {
  login: '/login',
  /** After signing in: choose the gym and role, then on to the right portal. */
  continue: '/login/continue',
  /** Ends the local session (cookies) and returns to the login page. */
  endSession: '/login/end-session',
  forgotPassword: '/forgot-password',
  resetPassword: '/reset-password',
  /** First login with a temporary password (FR-ACC-06). */
  changePassword: '/change-password',
} as const;
