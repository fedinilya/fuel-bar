import { createContext, use, useEffect, useState, type ReactNode } from "react";
import {
  matchLanguage,
  readSavedLanguage,
  saveLanguage,
  type Language,
} from "@/i18n/language";
import { ru, type Dictionary } from "@/i18n/ru";
import { uk } from "@/i18n/uk";
import { parseIsoDate } from "@/lib/date-time";
import { telegramLanguage } from "@/lib/telegram";

const dictionaries: Record<Language, Dictionary> = { uk, ru };

interface I18n {
  language: Language;
  setLanguage(language: Language): void;
  t: Dictionary;
  formatPrice(value: number): string;
  /** Formats `YYYY-MM-DD` as a short localized date with the weekday. */
  formatDate(isoDate: string): string;
}

const I18nContext = createContext<I18n | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState(() =>
    matchLanguage([readSavedLanguage(), telegramLanguage, ...navigator.languages]),
  );
  const t = dictionaries[language];

  useEffect(() => {
    document.documentElement.lang = language;
    document.title = t.pageTitle;
  }, [language, t]);

  const value: I18n = {
    language,
    setLanguage(next) {
      setLanguage(next);
      saveLanguage(next);
    },
    t,
    formatPrice: (amount) => `${amount.toLocaleString(t.locale)} ₴`,
    formatDate: (isoDate) =>
      parseIsoDate(isoDate)?.toLocaleDateString(t.locale, {
        weekday: "short",
        day: "numeric",
        month: "short",
      }) ?? "",
  };

  return <I18nContext value={value}>{children}</I18nContext>;
}

export function useI18n() {
  const context = use(I18nContext);
  if (!context) throw new Error("useI18n must be used inside I18nProvider");
  return context;
}
