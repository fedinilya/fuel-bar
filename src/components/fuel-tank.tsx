import { useAnimatedNumber } from "@/hooks/use-animated-number";
import { useI18n } from "@/i18n";
import { VOLUME } from "@/lib/pricing";
import { cn } from "@/lib/utils";

// Keeps the wave visible at both ends of the range.
const MIN_LEVEL = 14;
const MAX_LEVEL = 84;

/** Shows the chosen volume as a tank filling with fuel. */
export function FuelTank({ liters }: { liters: number }) {
  const { t } = useI18n();
  const shownLiters = useAnimatedNumber(liters);
  const share = (liters - VOLUME.min) / (VOLUME.max - VOLUME.min);
  const level = MIN_LEVEL + share * (MAX_LEVEL - MIN_LEVEL);

  return (
    <div
      className={cn(
        "relative grid h-28 place-items-center overflow-hidden rounded-2xl bg-black/25 inset-ring transition-shadow duration-700",
        liters === VOLUME.max
          ? "shadow-[0_0_36px_rgb(245_138_162/55%)] inset-ring-accent"
          : "inset-ring-line",
      )}
    >
      <div
        className="absolute inset-0 transition-transform duration-700 ease-out"
        style={{ transform: `translateY(${100 - level}%)` }}
        aria-hidden="true"
      >
        <Wave className="animate-wave-slow text-primary/50" />
        <Wave className="animate-wave text-primary" />
        <div className="h-full bg-linear-to-b from-primary to-[#7d1734]" />
      </div>
      <p className="relative text-shadow-md" aria-hidden="true">
        <span className="text-5xl font-bold tabular-nums">{shownLiters}</span>{" "}
        <span className="text-xl">{t.literUnit}</span>
      </p>
      <p className="sr-only" aria-live="polite">
        {liters} {t.literUnit}
      </p>
    </div>
  );
}

/** Twice the tank width with a repeating shape, so shifting it by half loops seamlessly. */
function Wave({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 200 10"
      preserveAspectRatio="none"
      className={`absolute bottom-full left-0 -mb-px h-2.5 w-[200%] fill-current ${className}`}
    >
      <path d="M0 5Q12.5-3 25 5T50 5T75 5T100 5T125 5T150 5T175 5T200 5V10H0Z" />
    </svg>
  );
}
