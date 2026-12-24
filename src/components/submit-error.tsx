import { useEffect, useRef } from "react";
import { CircleAlert } from "lucide-react";
import { useI18n } from "@/i18n";
import type { OrderSubmitError } from "@/lib/order-api";

export function SubmitError({ error }: { error: OrderSubmitError }) {
  const { t } = useI18n();
  const ref = useRef<HTMLDivElement>(null);

  // The submit button is always on screen, so this message may be far out of view.
  useEffect(() => {
    ref.current?.scrollIntoView({ block: "center" });
  }, [error]);

  return (
    <div
      ref={ref}
      role="alert"
      className="flex gap-3 rounded-2xl border border-danger/50 bg-danger/10 p-4"
    >
      <CircleAlert className="size-5 shrink-0 text-danger" aria-hidden="true" />
      <div className="min-w-0 wrap-anywhere">
        <p>{t.submitErrors[error.code]}</p>
        {error.detail && <p className="mt-1 text-sm text-muted">{error.detail}</p>}
      </div>
    </div>
  );
}
