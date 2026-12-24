import { Button } from "@/components/ui/button";
import { useAnimatedNumber } from "@/hooks/use-animated-number";
import { useI18n } from "@/i18n";

interface OrderBarProps {
  total: number;
  isSending: boolean;
  onSubmit(): void;
}

export function OrderBar({ total, isSending, onSubmit }: OrderBarProps) {
  const { t, formatPrice } = useI18n();
  const shownTotal = useAnimatedNumber(total);

  return (
    <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-background/55 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl">
      <div className="mx-auto flex max-w-lg items-center justify-between gap-4 px-4 py-3">
        <p className="grid">
          <span className="text-xs text-muted">{t.checkout.total}</span>
          <span
            className="text-2xl leading-7 font-bold whitespace-nowrap tabular-nums"
            aria-hidden="true"
          >
            {formatPrice(shownTotal)}
          </span>
          <span className="sr-only" aria-live="polite">
            {formatPrice(total)}
          </span>
        </p>
        <Button className="min-w-40" disabled={isSending} onClick={onSubmit}>
          {isSending ? t.checkout.sending : t.checkout.submit}
        </Button>
      </div>
    </div>
  );
}
