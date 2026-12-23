import { Minus, Plus } from "lucide-react";
import { FuelTank } from "@/components/fuel-tank";
import { Button } from "@/components/ui/button";
import { Section } from "@/components/ui/section";
import { Slider } from "@/components/ui/slider";
import { useI18n } from "@/i18n";
import { VOLUME } from "@/lib/order";
import { BULK_PRICE_PER_LITER, BULK_PRICE_THRESHOLD } from "@/lib/pricing";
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

  function change(next: number) {
    haptics.selection();
    onChange(next);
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
        <FuelTank liters={liters} />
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

      <Slider label={t.volume.slider} {...VOLUME} value={liters} onChange={change} />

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

      <p className={cn("text-center text-sm", savings > 0 ? "text-success" : "text-muted")}>
        {savings > 0
          ? t.volume.savings(formatPrice(savings))
          : t.volume.bulkHint(BULK_PRICE_THRESHOLD, BULK_PRICE_PER_LITER)}
      </p>
    </Section>
  );
}
