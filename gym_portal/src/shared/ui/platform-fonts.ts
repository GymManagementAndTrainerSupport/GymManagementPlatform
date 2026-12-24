import { Mulish, Oswald } from 'next/font/google';

// The platform's type: Mulish for text, Oswald (condensed) for uppercase titles. One instance,
// shared by the public site, the sign-in pages and modals rendered above them.
const mulish = Mulish({ variable: '--font-mulish', subsets: ['latin'], display: 'swap' });
const oswald = Oswald({ variable: '--font-oswald', subsets: ['latin'], display: 'swap' });

/** Put on an ancestor to enable `font-display` and `font-heading`. */
export const platformFontVariables = `${mulish.variable} ${oswald.variable}`;
