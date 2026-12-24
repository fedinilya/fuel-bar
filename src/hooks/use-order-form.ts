import { useRef, useState } from "react";
import {
  EMPTY_ORDER,
  VALIDATED_FIELDS,
  validateOrder,
  type OrderDraft,
  type OrderErrors,
} from "@/lib/order";
import { OrderSubmitError, submitOrder } from "@/lib/order-api";
import { haptics } from "@/lib/telegram";

export interface ConfirmedOrder {
  number: string;
  order: OrderDraft;
}

export function useOrderForm() {
  const [order, setOrder] = useState(EMPTY_ORDER);
  const [errors, setErrors] = useState<OrderErrors>({});
  const [submitError, setSubmitError] = useState<OrderSubmitError>();
  const [isSending, setIsSending] = useState(false);
  const [confirmed, setConfirmed] = useState<ConfirmedOrder>();
  // State updates are async, so a fast double tap needs a synchronous guard.
  const isSubmitting = useRef(false);

  function update(patch: Partial<OrderDraft>) {
    setOrder((current) => ({ ...current, ...patch }));
    setErrors((current) => {
      const next = { ...current };
      for (const field of Object.keys(patch) as (keyof OrderDraft)[]) delete next[field];
      // Whether a time is in the past depends on the chosen date.
      if ("deliveryDate" in patch) delete next.deliveryTime;
      return next;
    });
  }

  async function submit() {
    if (isSubmitting.current) return;

    const nextErrors = validateOrder(order);
    setErrors(nextErrors);
    setSubmitError(undefined);

    const firstInvalid = VALIDATED_FIELDS.find((field) => nextErrors[field]);
    if (firstInvalid) {
      haptics.notify("error");
      document.getElementById(firstInvalid)?.focus();
      return;
    }

    isSubmitting.current = true;
    setIsSending(true);
    try {
      const number = await submitOrder(order);
      setConfirmed({ number, order });
      haptics.notify("success");
    } catch (error) {
      setSubmitError(error instanceof OrderSubmitError ? error : new OrderSubmitError("failed"));
      haptics.notify("error");
    } finally {
      isSubmitting.current = false;
      setIsSending(false);
    }
  }

  function reset() {
    setOrder(EMPTY_ORDER);
    setErrors({});
    setSubmitError(undefined);
    setConfirmed(undefined);
  }

  return { order, errors, submitError, isSending, confirmed, update, submit, reset };
}
