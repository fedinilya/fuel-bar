import { useI18n } from "@/i18n";
import { LANGUAGES, type Language } from "@/i18n/language";
import { cn } from "@/lib/utils";

const LABELS: Record<Language, { short: string; full: string }> = {
  uk: { short: "УКР", full: "Українська" },
  ru: { short: "РУС", full: "Русский" },
};

export function LanguageSwitcher() {
  const { language, setLanguage, t } = useI18n();

  return (
    <div role="group" aria-label={t.language} className="flex glass rounded-xl p-1">
      {LANGUAGES.map((option) => (
        <button
          key={option}
          type="button"
          lang={option}
          aria-label={LABELS[option].full}
          aria-pressed={option === language}
          onClick={() => setLanguage(option)}
          className={cn(
            "h-9 rounded-lg px-2.5 text-xs font-semibold transition-colors",
            option === language ? "bg-line text-foreground" : "text-muted hover:text-foreground",
          )}
        >
          {LABELS[option].short}
        </button>
      ))}
    </div>
  );
}
