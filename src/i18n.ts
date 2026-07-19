import { notFound } from 'next/navigation';
import { getRequestConfig } from 'next-intl/server';
import { cookies } from 'next/headers';

export const locales = ['en', 'am', 'om'] as const;
export type Locale = (typeof locales)[number];

export const localeConfig: Record<
  Locale,
  { label: string; nativeName: string; dir: 'ltr' | 'rtl' }
> = {
  en: { label: 'English', nativeName: 'English', dir: 'ltr' },
  am: { label: 'Amharic', nativeName: 'አማርኛ', dir: 'ltr' },
  om: { label: 'Oromo', nativeName: 'Oromoo', dir: 'ltr' }
};

export default getRequestConfig(async () => {
  const cookieStore = await cookies();
  const locale = (cookieStore.get('locale')?.value as Locale) || 'en';

  if (!locales.includes(locale)) {
    notFound();
  }

  return {
    locale,
    messages: (await import(`../messages/${locale}.json`)).default
  };
});

export async function getLocale(): Promise<Locale> {
  const cookieStore = await cookies();
  const locale = cookieStore.get('locale')?.value as Locale | undefined;
  return locales.includes(locale as Locale) ? (locale as Locale) : 'en';
}

export function isValidLocale(locale: string): locale is Locale {
  return locales.includes(locale as Locale);
}
