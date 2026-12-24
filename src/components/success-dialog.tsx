import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import type { ConfirmedOrder } from "@/hooks/use-order-form";
import { useTelegramSheet } from "@/hooks/use-telegram-sheet";
import { useI18n } from "@/i18n";
import { calculatePricing } from "@/lib/pricing";

interface SuccessDialogProps {
  confirmed: ConfirmedOrder;
  onClose(): void;
}

export function SuccessDialog({ confirmed: { number, order }, onClose }: SuccessDialogProps) {
  const { t, formatPrice, formatDate } = useI18n();
  useTelegramSheet(true, onClose);
  const rows = [
    [t.success.number, number],
    [t.success.volume, `${t.fuel.name}, ${order.liters} ${t.literUnit}`],
    [t.success.total, formatPrice(calculatePricing(order.liters).total)],
    [t.success.address, order.address.trim()],
    [
      t.success.delivery,
      [formatDate(order.deliveryDate), order.deliveryTime].filter(Boolean).join(", "),
    ],
    [t.success.comment, order.comment.trim()],
  ].filter(([, value]) => value);

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <div className="grid justify-items-center gap-2 pt-2 text-center">
          <span className="mb-1 grid size-14 animate-pop place-items-center rounded-full bg-success text-background">
            <Check
              className="size-7 animate-draw [stroke-dasharray:24]"
              strokeWidth={3}
              aria-hidden="true"
            />
          </span>
          <DialogTitle>{t.success.title}</DialogTitle>
          <p className="text-muted">
            {t.success.operator} <span className="whitespace-nowrap">{order.phone}</span>
          </p>
        </div>
        <dl className="grid gap-3 rounded-2xl bg-field p-4 text-sm">
          {rows.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4">
              <dt className="shrink-0 text-muted">{label}</dt>
              <dd className="min-w-0 text-right font-medium wrap-anywhere">{value}</dd>
            </div>
          ))}
        </dl>
        <Button onClick={onClose}>{t.success.done}</Button>
      </DialogContent>
    </Dialog>
  );
}
