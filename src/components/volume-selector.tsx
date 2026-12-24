import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { ConfettiBurst } from "@/components/confetti-burst";
import { FuelTank } from "@/components/fuel-tank";
import { Button } from "@/components/ui/button";
import { Section } from "@/components/ui/section";
import { Slider } from "@/components/ui/slider";
import { useI18n } from "@/i18n";
import { BULK_PRICE_PER_LITER, BULK_PRICE_THRESHOLD, VOLUME } from "@/lib/pricing";
import { haptics } from "@/lib/telegram";
import { cn } from "@/lib/utils";

const PRESETS = [10, 20, 50, 100, 200, 300];

interface VolumeSelectorProps {
  liters: number;
  savings: number;
  onChange(liters: number): void;
}

export function VolumeSelector({ liters, savings, onChange }: VolumeSelectorProps) {
  const { t, formatPrice } = useI18n();

  const [celebrations, setCelebrations] = useState(0);
  const isMax = liters === VOLUME.max;

  function change(next: number) {
    // Only on reaching the maximum, not when coming back to this step with it chosen.
    if (next === VOLUME.max && !isMax) {
      haptics.notify("success");
      setCelebrations((count) => count + 1);
    }
    onChange(next);
  }

  function slide(next: number) {
    haptics.selection();
    change(next);
  }

  return (
    <Section title={t.volume.title}>
      <div className="flex items-center gap-3">
        <Button
          variant="secondary"
          size="icon"
          className="size-13"
          aria-label={t.volume.decrease}
          disabled={liters <= VOLUME.min}
          onClick={() => change(liters - VOLUME.step)}
        >
          <Minus aria-hidden="true" />
        </Button>
        <div className="relative min-w-0 flex-1">
          <FuelTank liters={liters} />
          {isMax && celebrations > 0 && <ConfettiBurst key={celebrations} />}
        </div>
        <Button
          variant="secondary"
          size="icon"
          className="size-13"
          aria-label={t.volume.increase}
          disabled={liters >= VOLUME.max}
          onClick={() => change(liters + VOLUME.step)}
        >
          <Plus aria-hidden="true" />
        </Button>
      </div>

      <Slider label={t.volume.slider} {...VOLUME} value={liters} onChange={slide} />

      <div className="grid grid-cols-6 gap-1.5" role="group" aria-label={t.volume.presets}>
        {PRESETS.map((preset) => (
          <Button
            key={preset}
            size="sm"
            variant={preset === liters ? "primary" : "secondary"}
            aria-pressed={preset === liters}
            onClick={() => change(preset)}
          >
            {preset}
          </Button>
        ))}
      </div>

      <p
        key={isMax ? "max" : "usual"}
        className={cn(
          "text-center text-sm",
          savings > 0 ? "text-success" : "text-muted",
          isMax && "animate-pop font-semibold",
        )}
      >
        {isMax
          ? t.volume.maxReached(formatPrice(savings))
          : savings > 0
            ? t.volume.savings(formatPrice(savings))
            : t.volume.bulkHint(BULK_PRICE_THRESHOLD, BULK_PRICE_PER_LITER)}
      </p>
    </Section>
  );
}
