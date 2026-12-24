import { useI18n } from "@/i18n";
import { STANDARD_PRICE_PER_LITER } from "@/lib/pricing";
import { cn } from "@/lib/utils";

interface FuelSummaryProps {
  pricePerLiter: number;
}

/** The only fuel on sale and its current price; there is nothing to choose here. */
export function FuelSummary({ pricePerLiter }: FuelSummaryProps) {
  const { t } = useI18n();
  const isDiscounted = pricePerLiter < STANDARD_PRICE_PER_LITER;

  return (
    <section className="flex items-center justify-between gap-4 glass rounded-3xl p-5 [--glass-tint:rgb(150_28_62/72%)]">
      <div className="min-w-0">
        <h1 className="text-2xl leading-8 font-bold">{t.fuel.name}</h1>
        <p className="text-sm text-white/75">{t.fuel.subtitle}</p>
      </div>
      <p className="shrink-0 text-right" aria-live="polite">
        <span
          key={pricePerLiter}
          className="inline-block animate-pop text-4xl font-bold tabular-nums"
        >
          {pricePerLiter}
        </span>{" "}
        <span className="text-sm text-white/75">{t.perLiter}</span>
        <s
          className={cn("block text-sm text-white/75 tabular-nums", !isDiscounted && "invisible")}
          aria-hidden="true"
        >
          {STANDARD_PRICE_PER_LITER} {t.perLiter}
        </s>
      </p>
    </section>
  );
}
