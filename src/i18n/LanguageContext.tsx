import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Lang, TRANSLATIONS, TranslationKey } from './translations';
import { ScenarioMode } from '../types/health';

const LANG_STORAGE_KEY = 'vitalsense_lang_v1';

interface LanguageContextValue {
  lang: Lang;
  isRtl: boolean;
  setLang: (lang: Lang) => void;
  toggleLang: () => void;
  t: (key: TranslationKey, params?: Record<string, string | number>) => string;
  translateStatus: (status: 'Normal' | 'Warning' | 'Critical') => string;
  translateScenario: (scenario: ScenarioMode) => string;
  translateSeverity: (severity: 'critical' | 'warning' | 'info') => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Lang>(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === 'ar' || saved === 'en') return saved;
    } catch {
      // ignore storage errors
    }
    return 'en';
  });

  const isRtl = lang === 'ar';

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // ignore storage errors
    }
  }, [lang, isRtl]);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => (prev === 'en' ? 'ar' : 'en'));
  }, []);

  const t = useCallback(
    (key: TranslationKey, params?: Record<string, string | number>) => {
      const dict = TRANSLATIONS[lang];
      let str: string = (dict[key] as string) ?? (TRANSLATIONS.en[key] as string) ?? key;
      if (params) {
        for (const [k, v] of Object.entries(params)) {
          str = str.replaceAll(`{${k}}`, String(v));
        }
      }
      return str;
    },
    [lang]
  );

  const translateStatus = useCallback(
    (status: 'Normal' | 'Warning' | 'Critical') => {
      if (status === 'Critical') return t('critical');
      if (status === 'Warning') return t('warning');
      return t('normal');
    },
    [t]
  );

  const translateScenario = useCallback(
    (scenario: ScenarioMode) => {
      const map: Record<ScenarioMode, TranslationKey> = {
        normal: 'scenario_normal',
        abnormal: 'scenario_abnormal',
        fever: 'scenario_fever',
        tachycardia: 'scenario_tachycardia',
        hypothermia: 'scenario_hypothermia',
        custom: 'scenario_custom',
      };
      return t(map[scenario]);
    },
    [t]
  );

  const translateSeverity = useCallback(
    (severity: 'critical' | 'warning' | 'info') => {
      if (severity === 'critical') return t('critical');
      if (severity === 'warning') return t('warning');
      return lang === 'ar' ? 'معلومات' : 'Info';
    },
    [t, lang]
  );

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      isRtl,
      setLang,
      toggleLang,
      t,
      translateStatus,
      translateScenario,
      translateSeverity,
    }),
    [lang, isRtl, setLang, toggleLang, t, translateStatus, translateScenario, translateSeverity]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}
