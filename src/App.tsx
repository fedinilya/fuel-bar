import { AppHeader } from "@/components/app-header";
import { DeliveryForm } from "@/components/delivery-form";
import { FuelSummary } from "@/components/fuel-summary";
import { OrderBar } from "@/components/order-bar";
import { SubmitError } from "@/components/submit-error";
import { SuccessDialog } from "@/components/success-dialog";
import { VolumeSelector } from "@/components/volume-selector";
import { useOrderForm } from "@/hooks/use-order-form";
import { useTelegramMainButton } from "@/hooks/use-telegram-main-button";
import { useI18n } from "@/i18n";
import { calculatePricing } from "@/lib/pricing";
import { telegramMainButton } from "@/lib/telegram";
import { cn } from "@/lib/utils";

export default function App() {
  const { t, formatPrice } = useI18n();
  const { order, errors, submitError, isSending, confirmed, update, submit, reset } =
    useOrderForm();
  const { pricePerLiter, total, savings } = calculatePricing(order.liters);

  useTelegramMainButton({
    text: isSending ? t.checkout.sending : `${t.checkout.submit} · ${formatPrice(total)}`,
    loading: isSending,
    onClick: submit,
  });

  return (
    <>
      <main
        className={cn(
          "mx-auto grid max-w-lg gap-3 px-4 pt-4",
          "*:animate-rise *:nth-2:[animation-delay:70ms] *:nth-3:[animation-delay:140ms] *:nth-4:[animation-delay:210ms]",
          telegramMainButton ? "pb-6" : "pb-[calc(6.5rem+env(safe-area-inset-bottom))]",
        )}
      >
        <AppHeader />
        <FuelSummary pricePerLiter={pricePerLiter} />
        <VolumeSelector
          liters={order.liters}
          savings={savings}
          onChange={(liters) => update({ liters })}
        />
        <DeliveryForm order={order} errors={errors} onChange={update} />
        {submitError && <SubmitError error={submitError} />}
      </main>

      {!telegramMainButton && <OrderBar total={total} isSending={isSending} onSubmit={submit} />}
      {confirmed && <SuccessDialog confirmed={confirmed} onClose={reset} />}
    </>
  );
}
