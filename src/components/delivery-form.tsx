import { MapPin, MessageCircle } from "lucide-react";
import { DatePicker } from "@/components/date-picker";
import { TextAreaField, TextField } from "@/components/field";
import { PhoneField } from "@/components/phone-field";
import { TimePicker } from "@/components/time-picker";
import { Section } from "@/components/ui/section";
import { useI18n } from "@/i18n";
import { toIsoDate, toTime } from "@/lib/date-time";
import type { OrderDraft, OrderErrors } from "@/lib/order";

interface DeliveryFormProps {
  order: OrderDraft;
  errors: OrderErrors;
  onChange(patch: Partial<OrderDraft>): void;
}

/** Control ids match OrderDraft keys: useOrderForm focuses invalid fields by them. */
export function DeliveryForm({ order, errors, onChange }: DeliveryFormProps) {
  const { t } = useI18n();
  const now = new Date();

  function errorText(field: keyof OrderDraft) {
    const code = errors[field];
    return code && t.fieldErrors[code];
  }

  return (
    <Section title={t.delivery.title}>
      <div className="grid gap-2.5">
        <TextField
          id="address"
          label={t.delivery.address}
          icon={MapPin}
          required
          error={errorText("address")}
          value={order.address}
          onChange={(event) => onChange({ address: event.target.value })}
          placeholder={t.delivery.addressPlaceholder}
          autoComplete="street-address"
          maxLength={500}
        />
        <PhoneField
          id="phone"
          label={t.delivery.phone}
          error={errorText("phone")}
          value={order.phone}
          onChange={(phone) => onChange({ phone })}
        />
        <div className="grid gap-2.5 min-[360px]:grid-cols-2">
          <DatePicker
            id="deliveryDate"
            value={order.deliveryDate}
            error={errorText("deliveryDate")}
            onChange={(deliveryDate) => onChange({ deliveryDate })}
          />
          <TimePicker
            id="deliveryTime"
            value={order.deliveryTime}
            minimumTime={order.deliveryDate === toIsoDate(now) ? toTime(now) : undefined}
            error={errorText("deliveryTime")}
            onChange={(deliveryTime) => onChange({ deliveryTime })}
          />
        </div>
        <TextAreaField
          id="comment"
          label={t.delivery.comment}
          icon={MessageCircle}
          value={order.comment}
          onChange={(event) => onChange({ comment: event.target.value })}
          placeholder={t.delivery.commentPlaceholder}
          maxLength={1000}
        />
      </div>
      <p className="text-center text-sm text-muted">{t.delivery.optionalHint}</p>
    </Section>
  );
}
