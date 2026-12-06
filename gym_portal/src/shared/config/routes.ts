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
