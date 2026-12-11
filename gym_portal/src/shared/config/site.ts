// Platform-wide brand settings for the public website.
// The official platform name and logo have not been decided yet: `name` is a neutral
// placeholder and `logo` is empty, so the navbar and footer render a text brand.
// When a logo is ready, put it in /public and set `logo` (e.g. { src: '/brand/logo.svg', width: 140, height: 32 }).
export const siteConfig: {
  name: string;
  logo: { src: string; width: number; height: number } | null;
  /** Where the platform operates. Maps open here and stay within `bounds`. */
  serviceArea: {
    name: string;
    center: { lat: number; lng: number };
    bounds: { south: number; west: number; north: number; east: number };
  };
} = {
  name: 'Gym Platform',
  logo: null,
  serviceArea: {
    name: 'Addis Ababa',
    center: { lat: 9.02, lng: 38.76 },
    // The city's sub-cities with a margin for the edges of the metro area.
    bounds: { south: 8.8, west: 38.6, north: 9.15, east: 38.95 },
  },
};
