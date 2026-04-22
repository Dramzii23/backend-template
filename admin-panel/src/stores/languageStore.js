import { create } from 'zustand';
import { translations } from '../i18n/translations';

const SUPPORTED_LOCALES = ['en', 'es'];
const STORAGE_KEY = 'admin_language';

function getInitialLocale() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored && SUPPORTED_LOCALES.includes(stored)) {
      return stored;
    }
  } catch {
    // localStorage unavailable
  }
  return 'en';
}

const useLanguageStore = create((set, get) => ({
  locale: getInitialLocale(),

  setLocale: (locale) => {
    if (!SUPPORTED_LOCALES.includes(locale)) return;
    try {
      localStorage.setItem(STORAGE_KEY, locale);
    } catch {
      // localStorage unavailable — locale still works in-memory
    }
    set({ locale });
  },

  t: (key, params) => {
    const { locale } = get();
    const value = translations[locale]?.[key];
    if (value == null) return key;
    if (!params) return value;
    return value.replace(/\{(\w+)\}/g, (_, paramName) =>
      params[paramName] !== undefined ? String(params[paramName]) : `{${paramName}}`
    );
  },
}));

export default useLanguageStore;
