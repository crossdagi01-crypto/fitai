import en from '@/messages/en.json';
import am from '@/messages/am.json';
import om from '@/messages/om.json';

type TranslationValue = string | { [key: string]: TranslationValue };
type Translations = Record<string, TranslationValue>;

const messages: Record<string, Translations> = { en, am, om };

let currentLocale = 'en';

export function setLocale(locale: string) {
  if (messages[locale]) {
    currentLocale = locale;
  }
}

export function getLocale() {
  return currentLocale;
}

export function t(key: string, params?: Record<string, string | number>): string {
  const keys = key.split('.');
  let value: TranslationValue = messages[currentLocale];

  for (const k of keys) {
    if (value && typeof value === 'object' && k in value) {
      value = value[k];
    } else {
      return key;
    }
  }

  if (typeof value !== 'string') {
    return key;
  }

  if (params) {
    return value.replace(/\{\{(\w+)\}\}/g, (_, paramKey) => {
      return String(params[paramKey] ?? `{{${paramKey}}}`);
    });
  }

  return value;
}

export function useTranslation() {
  return { t, locale: currentLocale, setLocale };
}
