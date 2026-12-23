import { CalendarDays } from "lucide-react";
import { ru } from "react-day-picker/locale/ru";
import { uk } from "react-day-picker/locale/uk";
import { PickerField, type PickerProps } from "@/components/picker-field";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { useI18n } from "@/i18n";
import { addDays, parseIsoDate, toIsoDate } from "@/lib/date-time";

const calendarLocales = { uk, ru };

export function DatePicker(props: PickerProps) {
  const { t, language, formatDate } = useI18n();
  const today = new Date();
  const selected = parseIsoDate(props.value);
  const shortcuts = [
    { label: t.delivery.today, value: toIsoDate(today) },
    { label: t.delivery.tomorrow, value: toIsoDate(addDays(today, 1)) },
  ];

  return (
    <PickerField
      {...props}
      label={t.delivery.date}
      title={t.delivery.pickDate}
      placeholder={t.delivery.anyDate}
      icon={CalendarDays}
      displayValue={formatDate(props.value)}
    >
      {(pick) => (
        <>
          <div className="grid grid-cols-2 gap-2">
            {shortcuts.map((shortcut) => (
              <Button
                key={shortcut.value}
                size="sm"
                variant={props.value === shortcut.value ? "primary" : "secondary"}
                aria-pressed={props.value === shortcut.value}
                onClick={() => pick(shortcut.value)}
              >
                {shortcut.label}
              </Button>
            ))}
          </div>
          <Calendar
            mode="single"
            required
            locale={calendarLocales[language]}
            selected={selected}
            defaultMonth={selected}
            startMonth={today}
            disabled={{ before: today }}
            onSelect={(date) => pick(toIsoDate(date))}
          />
        </>
      )}
    </PickerField>
  );
}
