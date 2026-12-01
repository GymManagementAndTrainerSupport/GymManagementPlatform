import type { Locale } from './config';

const dictionaries = {
  en: () => import('@/messages/en.json').then((m) => m.default),
  am: () => import('@/messages/am.json').then((m) => m.default),
};

export const getDictionary = (locale: Locale) => dictionaries[locale]();
