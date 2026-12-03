import i18n from 'i18next';
import { initReactI18next, useTranslation } from 'react-i18next';
import type { Language } from '@/types/domain';
import en from './en.json';
import tl from './tl.json';

const LANG_KEY = 'gmarinduque.language';

const stored = (): Language => {
  try {
    const value = localStorage.getItem(LANG_KEY);
    return value === 'tl' ? 'tl' : 'en';
  } catch {
    return 'en';
  }
};

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    tl: { translation: tl },
  },
  lng: stored(),
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
  returnNull: false,
});

document.documentElement.lang = i18n.language;

export const setLanguage = (language: Language) => {
  void i18n.changeLanguage(language);
  document.documentElement.lang = language;
  try {
    localStorage.setItem(LANG_KEY, language);
  } catch {
    // Preference is best-effort when storage is blocked.
  }
};

export const currentLanguage = (): Language => (i18n.language === 'tl' ? 'tl' : 'en');

export function useI18n() {
  const { t } = useTranslation();
  const language = currentLanguage();
  const c = (enText: string, tlText: string) => (language === 'tl' ? tlText : enText);
  return { t, c, language, setLanguage };
}

export default i18n;
