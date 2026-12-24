export const LANGUAGES = ["uk", "ru"] as const;
export type Language = (typeof LANGUAGES)[number];

const STORAGE_KEY = "fuel-bar-language";

/** Picks the first supported language from a list of BCP 47 tags; Ukrainian is the default. */
export function matchLanguage(candidates: readonly (string | null | undefined)[]): Language {
  for (const candidate of candidates) {
    const base = candidate?.toLowerCase().split("-")[0];
    const match = LANGUAGES.find((language) => language === base);
    if (match) return match;
  }
  return "uk";
}

// Storage can be blocked in embedded web views; the choice then lasts until reload.
export function readSavedLanguage() {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export function saveLanguage(language: Language) {
  try {
    localStorage.setItem(STORAGE_KEY, language);
  } catch {
    // Nothing to do: see above.
  }
}
