'use client';

import { useState, useEffect } from 'react';
import { locales, localeConfig, type Locale } from '@/i18n';
import { useRouter } from 'next/navigation';

export function LanguageSwitcher() {
  const [currentLocale, setCurrentLocale] = useState<Locale>('en');
  const [isOpen, setIsOpen] = useState(false);
  const router = useRouter();

  useEffect(() => {
    // Read locale from cookie
    const match = document.cookie.match(/locale=([^;]+)/);
    if (match && locales.includes(match[1] as Locale)) {
      setCurrentLocale(match[1] as Locale);
    }
  }, []);

  const switchLocale = (locale: Locale) => {
    // Set locale cookie (30 days)
    document.cookie = `locale=${locale};path=/;max-age=${30 * 24 * 60 * 60};SameSite=Lax`;
    setCurrentLocale(locale);
    setIsOpen(false);

    // Refresh to apply new locale
    router.refresh();
  };

  return (
    <div className='relative'>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className='flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors'
        aria-label='Select language'
      >
        <span className='text-lg'>🌍</span>
        <span className='text-sm font-medium'>{localeConfig[currentLocale].nativeName}</span>
        <svg
          className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
          fill='none'
          stroke='currentColor'
          viewBox='0 0 24 24'
        >
          <path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M19 9l-7 7-7-7' />
        </svg>
      </button>

      {isOpen && (
        <>
          <div className='fixed inset-0 z-40' onClick={() => setIsOpen(false)} />
          <div className='absolute right-0 mt-2 w-48 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 z-50'>
            <div className='py-1'>
              {locales.map((locale) => (
                <button
                  key={locale}
                  onClick={() => switchLocale(locale)}
                  className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors ${
                    currentLocale === locale
                      ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 font-medium'
                      : 'text-gray-700 dark:text-gray-300'
                  }`}
                >
                  <span className='mr-2'>{localeConfig[locale].nativeName}</span>
                  <span className='text-gray-400 text-xs'>({localeConfig[locale].label})</span>
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
