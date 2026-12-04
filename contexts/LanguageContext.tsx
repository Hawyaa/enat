'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';

type Language = 'en' | 'am' | 'om';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

// Import translations
import enTranslations from '@/lib/translations/en.json';
import amTranslations from '@/lib/translations/am.json';
import omTranslations from '@/lib/translations/om.json';

type TranslationObject = Record<string, unknown>;

const translations: { [lang in Language]: TranslationObject } = {
  en: enTranslations as unknown as TranslationObject,
  am: amTranslations as unknown as TranslationObject,
  om: omTranslations as unknown as TranslationObject,
};

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  // ✅ FIX: Check if window exists before accessing localStorage
  const [language, setLanguage] = useState<Language>(() => {
    if (typeof window !== 'undefined') {
      const savedLanguage = localStorage.getItem('language') as Language;
      if (savedLanguage && (savedLanguage === 'en' || savedLanguage === 'am' || savedLanguage === 'om')) {
        return savedLanguage;
      }
    }
    return 'en'; // Default fallback for server-side rendering
  });

  // useEffect is already safe because it ONLY runs in the browser
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('language', language);
    }
    document.documentElement.lang = language;
  }, [language]);

  const t = (key: string): string => {
    const keys = key.split('.');
    let value: unknown = translations[language];
    
    for (const k of keys) {
      if (
        typeof value === 'object' &&
        value !== null &&
        k in value
      ) {
        value = (value as Record<string, unknown>)[k];
      } else {
        return key;
      }
    }
    
    return typeof value === 'string' ? value : key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}