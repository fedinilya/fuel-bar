import { useRef, useState } from "react";
import { AppHeader } from "@/components/app-header";
import { DeliveryForm } from "@/components/delivery-form";
import { FuelSummary } from "@/components/fuel-summary";
import { OrderBar } from "@/components/order-bar";
import { SubmitError } from "@/components/submit-error";
import { SuccessDialog } from "@/components/success-dialog";
import { VolumeSelector } from "@/components/volume-selector";
import { VolumeSummary } from "@/components/volume-summary";
import { useOrderForm } from "@/hooks/use-order-form";
import { useTelegramBackButton } from "@/hooks/use-telegram-back-button";
import { useTelegramMainButton } from "@/hooks/use-telegram-main-button";
import { useI18n } from "@/i18n";
import { calculatePricing } from "@/lib/pricing";
import { telegramMainButton } from "@/lib/telegram";
import { cn } from "@/lib/utils";

type Step = "volume" | "delivery";

const DOUBLE_TAP_MS = 500;

/** Two short steps, so that each one fits a phone screen without scrolling. */
export default function App() {
  const { t, formatPrice } = useI18n();
  const { order, errors, submitError, isSending, confirmed, update, submit, reset } =
    useOrderForm();
  const [step, setStep] = useState<Step>("volume");
  const stepChangedAt = useRef(0);
  const { pricePerLiter, total, savings } = calculatePricing(order.liters);

  function goTo(next: Step) {
    if (isSending) return;
    stepChangedAt.current = performance.now();
    setStep(next);
    window.scrollTo(0, 0);
  }

  function handleMainAction() {
    if (step === "volume") return goTo("delivery");
    // Both steps share one button: a double tap on "Next" must not send the order.
    if (performance.now() - stepChangedAt.current > DOUBLE_TAP_MS) submit();
  }

  function finish() {
    reset();
    goTo("volume");
  }

  const actionLabel = step === "volume" ? t.checkout.next : t.checkout.submit;

  useTelegramBackButton(step === "delivery", () => goTo("volume"));
  useTelegramMainButton({
    text: isSending ? t.checkout.sending : `${actionLabel} · ${formatPrice(total)}`,
    loading: isSending,
    onClick: handleMainAction,
  });

  return (
    <>
      <main
        key={step}
        className={cn(
          "mx-auto grid max-w-lg gap-3 px-4 pt-[calc(1rem+var(--inset-top))]",
          "*:animate-rise *:nth-2:[animation-delay:70ms] *:nth-3:[animation-delay:140ms]",
          telegramMainButton ? "pb-4" : "pb-[calc(6rem+env(safe-area-inset-bottom))]",
        )}
      >
        {step === "volume" ? (
          <>
            <AppHeader />
            <FuelSummary pricePerLiter={pricePerLiter} />
            <VolumeSelector
              liters={order.liters}
              savings={savings}
              onChange={(liters) => update({ liters })}
            />
          </>
        ) : (
          <>
            <VolumeSummary liters={order.liters} onEdit={() => goTo("volume")} />
            <DeliveryForm order={order} errors={errors} onChange={update} />
            {submitError && <SubmitError error={submitError} />}
          </>
        )}
      </main>

      {!telegramMainButton && (
        <OrderBar
          total={total}
          label={isSending ? t.checkout.sending : actionLabel}
          disabled={isSending}
          onClick={handleMainAction}
        />
      )}
      {confirmed && <SuccessDialog confirmed={confirmed} onClose={finish} />}
    </>
  );
}
