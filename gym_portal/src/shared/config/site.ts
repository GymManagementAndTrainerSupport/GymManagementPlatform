// Platform-wide brand settings for the public website.
// The official platform name and logo have not been decided yet: `name` is a neutral
// placeholder and `logo` is empty, so the navbar and footer render a text brand.
// When a logo is ready, put it in /public and set `logo` (e.g. { src: '/brand/logo.svg', width: 140, height: 32 }).
export const siteConfig: {
  name: string;
  logo: { src: string; width: number; height: number } | null;
} = {
  name: 'Gym Platform',
  logo: null,
};
