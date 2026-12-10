import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { DnaDimensionKey } from '@workspace/api-client-react';
import {
  ALL_LANGUAGES,
  DICT,
  DIM_LABELS,
  LANGUAGES,
  ROLE_LABELS,
  getMissingTranslationKeys,
  type LangCode,
  type LanguageMeta,
} from './i18n-dict';

export {
  ALL_LANGUAGES,
  DICT,
  DIM_LABELS,
  LANGUAGES,
  ROLE_LABELS,
  getMissingTranslationKeys,
  type LangCode,
  type LanguageMeta,
};

const STORAGE_KEY = 'gem-mosaic-lang';

export function detectInitialLang(): LangCode {
  try {
    const saved = localStorage.getItem(STORAGE_KEY) as LangCode | null;
    if (saved && LANGUAGES.some((l) => l.code === saved)) return saved;
    const navLang = (navigator.language || 'en').slice(0, 2).toLowerCase() as LangCode;
    if (LANGUAGES.some((l) => l.code === navLang)) return navLang;
  } catch {
    // ignore storage errors
  }
  return 'en';
}

interface I18nCtx {
  lang: LangCode;
  meta: LanguageMeta;
  setLang: (code: LangCode) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
  dimLabel: (k: DnaDimensionKey | string) => string;
  dimShort: (k: DnaDimensionKey | string) => string;
  roleLabel: (role: string) => string;
}

const Ctx = createContext<I18nCtx | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<LangCode>(detectInitialLang);

  const setLang = (code: LangCode) => {
    if (!LANGUAGES.some((l) => l.code === code)) return;
    setLangState(code);
    try {
      localStorage.setItem(STORAGE_KEY, code);
    } catch {
      // ignore
    }
  };

  const meta = useMemo(
    () => LANGUAGES.find((l) => l.code === lang) ?? LANGUAGES[0],
    [lang],
  );

  useEffect(() => {
    document.documentElement.dir = meta.dir;
    document.documentElement.lang = meta.code;
  }, [meta]);

  const value = useMemo<I18nCtx>(
    () => ({
      lang,
      meta,
      setLang,
      t: (key, vars) => {
        let raw = DICT[lang]?.[key] ?? DICT.en[key] ?? key;
        if (vars) {
          for (const [k, v] of Object.entries(vars)) {
            raw = raw.replace(`{${k}}`, String(v));
          }
        }
        return raw;
      },
      dimLabel: (k) =>
        DIM_LABELS[lang]?.[k as DnaDimensionKey]?.label ??
        DIM_LABELS.en[k as DnaDimensionKey]?.label ??
        k,
      dimShort: (k) =>
        DIM_LABELS[lang]?.[k as DnaDimensionKey]?.short ??
        DIM_LABELS.en[k as DnaDimensionKey]?.short ??
        k,
      roleLabel: (r) => ROLE_LABELS[lang]?.[r] ?? ROLE_LABELS.en[r] ?? r,
    }),
    [lang, meta],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useI18n must be used inside LanguageProvider');
  return ctx;
}
