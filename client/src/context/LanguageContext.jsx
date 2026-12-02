import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { translationsApi } from '../api/endpoints';

const LanguageContext = createContext(null);
const STORAGE_KEY = 'lf_feed_language';
const TRANSLATIONS_CACHE_KEY = 'lf_feed_translations_cache_v4';
const LANGUAGES_CACHE_KEY = 'lf_feed_languages_cache_v4';

const DEFAULT_LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'te', label: 'Telugu' },
];

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) || 'en';
    } catch {
      return 'en';
    }
  });

  const [availableLanguages, setAvailableLanguages] = useState(() => {
    try {
      const cached = localStorage.getItem(LANGUAGES_CACHE_KEY);
      return cached ? JSON.parse(cached) : DEFAULT_LANGUAGES;
    } catch {
      return DEFAULT_LANGUAGES;
    }
  });

  const [dictState, setDictState] = useState(() => {
    try {
      const cached = localStorage.getItem(TRANSLATIONS_CACHE_KEY);
      return cached ? JSON.parse(cached) : {};
    } catch {
      return {};
    }
  });

  const [isLoaded, setIsLoaded] = useState(false);

  // Fetch translations and detected language columns dynamically from the database
  const fetchTranslations = useCallback(async () => {
    try {
      const res = await translationsApi.getAll();
      if (res.data?.success) {
        if (Array.isArray(res.data.languages) && res.data.languages.length > 0) {
          setAvailableLanguages(res.data.languages);
          try {
            localStorage.setItem(LANGUAGES_CACHE_KEY, JSON.stringify(res.data.languages));
          } catch {
            /* ignore quota */
          }
        }
        if (res.data.translations && typeof res.data.translations === 'object') {
          setDictState(res.data.translations);
          try {
            localStorage.setItem(TRANSLATIONS_CACHE_KEY, JSON.stringify(res.data.translations));
          } catch {
            /* ignore quota */
          }
        }
        setIsLoaded(true);
      }
    } catch (err) {
      console.warn('Could not fetch database translations; using cached translations:', err?.message);
    }
  }, []);

  useEffect(() => {
    fetchTranslations();
  }, [fetchTranslations]);

  const setLanguage = useCallback((newLang) => {
    if (!newLang || typeof newLang !== 'string') return;
    setLangState(newLang);
    try {
      localStorage.setItem(STORAGE_KEY, newLang);
    } catch {
      /* ignore */
    }
  }, []);

  // Listen for storage changes across windows/tabs
  useEffect(() => {
    function handleStorage(e) {
      if (e.key === STORAGE_KEY && e.newValue) {
        setLangState(e.newValue);
      }
    }
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const t = useCallback(
    (key, params = {}, fallback = null) => {
      let fb = fallback;
      let p = params;
      if (typeof params === 'string') {
        fb = params;
        p = {};
      }

      const currentDict = dictState[lang] || dictState.en || {};
      let text = currentDict[key] ?? dictState.en?.[key] ?? fb ?? null;

      if (text == null) {
        return null;
      }

      if (typeof text === 'string' && p && typeof p === 'object') {
        Object.entries(p).forEach(([pKey, pVal]) => {
          text = text.replace(new RegExp(`\\{${pKey}\\}`, 'g'), String(pVal));
        });
      }
      return text;
    },
    [dictState, lang]
  );

  const tIngredient = useCallback(
    (name) => {
      if (!name) return '';
      if (lang === 'en') return name;

      // Dynamic database translation lookup from MySQL translations table
      if (dictState[lang]) {
        // Direct key pattern match (e.g. ing_paddy_straw)
        const cleanKey = `ing_${String(name).toLowerCase().replace(/[^a-z0-9]+/g, '_')}`;
        if (dictState[lang][cleanKey]) {
          return dictState[lang][cleanKey];
        }

        // Match by looking up matching English ingredient name in the database dictionary
        if (dictState.en) {
          const found = Object.entries(dictState.en).find(
            ([, v]) =>
              typeof v === 'string' &&
              v.trim().toLowerCase() === String(name).trim().toLowerCase()
          );
          if (found && dictState[lang][found[0]]) {
            return dictState[lang][found[0]];
          }
        }
      }

      return name;
    },
    [dictState, lang]
  );

  return (
    <LanguageContext.Provider
      value={{
        lang,
        setLanguage,
        t,
        tIngredient,
        availableLanguages,
        isLoaded,
        reloadTranslations: fetchTranslations,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
