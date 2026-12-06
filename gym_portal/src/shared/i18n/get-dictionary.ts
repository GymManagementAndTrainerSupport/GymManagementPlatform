import type { Locale } from './config';
import type en from '@/messages/en.json';

// en.json is the source of truth for the dictionary shape; am.json must mirror its keys.
export type Dictionary = typeof en;
export type PublicDictionary = Dictionary['public'];

const dictionaries: Record<Locale, () => Promise<Dictionary>> = {
  en: () => import('@/messages/en.json').then((m) => m.default),
  am: () => import('@/messages/am.json').then((m) => m.default),
};

export const getDictionary = (locale: Locale) => dictionaries[locale]();
