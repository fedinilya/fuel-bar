import { ChevronLeft } from "lucide-react";
import { useI18n } from "@/i18n";

interface VolumeSummaryProps {
  liters: number;
  onEdit(): void;
}

/** What was chosen on the first step; tapping it goes back there. */
export function VolumeSummary({ liters, onEdit }: VolumeSummaryProps) {
  const { t } = useI18n();

  return (
    <button
      type="button"
      onClick={onEdit}
      className="flex min-h-13 items-center gap-2 glass rounded-2xl px-3 text-left [--glass-tint:rgb(150_28_62/72%)]"
    >
      <ChevronLeft className="size-5 shrink-0" aria-hidden="true" />
      <span className="min-w-0 flex-1 font-semibold">
        {t.fuel.name}, {liters} {t.literUnit}
      </span>
      <span className="text-sm text-white/75">{t.volume.edit}</span>
    </button>
  );
}
