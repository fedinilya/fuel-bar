import { toOrderPayload, type OrderDraft } from "@/lib/order";

export type OrderSubmitErrorCode = "network" | "rejected" | "failed" | "missingNumber";

export class OrderSubmitError extends Error {
  constructor(
    readonly code: OrderSubmitErrorCode,
    /** Diagnostic text from the server, when it sent one. */
    readonly detail?: string,
  ) {
    super(detail ?? code);
    this.name = "OrderSubmitError";
  }
}

/** Sends the order and returns its number. Throws OrderSubmitError on any failure. */
export async function submitOrder(order: OrderDraft): Promise<string> {
  let response: Response;
  try {
    response = await fetch("/api/order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(toOrderPayload(order)),
    });
  } catch {
    throw new OrderSubmitError("network");
  }

  const result = (await response.json().catch(() => ({}))) as {
    error?: string;
    orderNumber?: string;
  };
  if (!response.ok) {
    // The reason for a 400 is technical and only useful in the server log.
    if (response.status === 400) throw new OrderSubmitError("rejected");
    throw new OrderSubmitError("failed", result.error);
  }
  if (!result.orderNumber) throw new OrderSubmitError("missingNumber");
  return result.orderNumber;
}
