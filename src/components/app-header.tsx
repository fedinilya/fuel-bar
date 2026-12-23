import { Fuel } from "lucide-react";
import { LanguageSwitcher } from "@/components/language-switcher";
import { useI18n } from "@/i18n";

export function AppHeader() {
  const { t } = useI18n();

  return (
    <header className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-2.5">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary">
          <Fuel className="size-6" aria-hidden="true" />
        </span>
        <div>
          <p className="text-lg leading-6 font-bold tracking-wide">FUEL BAR</p>
          <p className="flex items-center gap-1.5 text-xs whitespace-nowrap text-muted">
            <span className="size-1.5 rounded-full bg-success" aria-hidden="true" />
            {t.deliveryOpen}
          </p>
        </div>
      </div>
      <LanguageSwitcher />
    </header>
  );
}
