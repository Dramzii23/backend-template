import useLanguageStore from '../stores/languageStore';

export function useTranslation() {
  const locale = useLanguageStore((s) => s.locale);
  const setLocale = useLanguageStore((s) => s.setLocale);
  const t = useLanguageStore((s) => s.t);
  return { t, locale, setLocale };
}
