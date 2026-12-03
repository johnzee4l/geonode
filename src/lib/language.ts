import { currentLanguage } from '@/i18n';

/** Bilingual copy helper usable outside React components. */
export const c = (en: string, tl: string) => (currentLanguage() === 'tl' ? tl : en);
