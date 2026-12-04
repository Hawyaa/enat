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
  // Always start with 'en' during SSR and initial client hydration to avoid
  // hydration mismatches across translated pages, then restore saved choice.
  const [language, setLanguageState] = useState<Language>('en');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedLanguage = localStorage.getItem('language') as Language | null;
      if (savedLanguage === 'en' || savedLanguage === 'am' || savedLanguage === 'om') {
        setLanguageState(savedLanguage);
      }
    }
  }, []);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    if (typeof window !== 'undefined') {
      localStorage.setItem('language', lang);
    }
  };

  useEffect(() => {
    document.documentElement.lang = language;
    const titles: Record<Language, string> = {
      en: 'Kelela — Safe Shelter & Protection',
      am: 'ከለላ — ጥበቃ፣ መጠለያ እና ደህንነት',
      om: 'Kelela — Eegumsa, Dahoo fi Deeggarsa Nagaa',
    };
    document.title = titles[language];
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