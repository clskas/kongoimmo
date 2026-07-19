"use client";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import fr, { type Translations } from "./fr";
import en from "./en";
import ln from "./ln";
import sw from "./sw";

const locales = { fr, en, ln, sw } as const;
export type Locale = keyof typeof locales;
const LOCALE_KEY = "kongoimmo_locale";

interface I18nContextValue {
  t: Translations;
  locale: Locale;
  setLocale: (locale: Locale) => void;
}

const I18nContext = createContext<I18nContextValue | null>(null);

function readStoredLocale(): Locale {
  if (typeof window === "undefined") return "fr";
  const stored = localStorage.getItem(LOCALE_KEY);
  if (stored && stored in locales) return stored as Locale;
  return "fr";
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(readStoredLocale);

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l);
    if (typeof window !== "undefined") localStorage.setItem(LOCALE_KEY, l);
  }, []);

  const value = useMemo(() => ({ t: locales[locale], locale, setLocale }), [locale, setLocale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used within I18nProvider");
  return ctx;
}