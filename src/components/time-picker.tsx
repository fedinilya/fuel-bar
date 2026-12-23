import { useState } from "react";
import { Clock3 } from "lucide-react";
import { PickerField, type PickerProps } from "@/components/picker-field";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n";
import {
  firstAvailableMinute,
  firstAvailableTime,
  HOURS,
  MINUTES,
  toTime,
} from "@/lib/date-time";

interface TimePickerProps extends PickerProps {
  /** Times before this `HH:MM` cannot be chosen. */
  minimumTime?: string;
}

export function TimePicker({ minimumTime, ...props }: TimePickerProps) {
  const { t } = useI18n();

  return (
    <PickerField
      {...props}
      label={t.delivery.time}
      title={t.delivery.pickTime}
      placeholder={t.delivery.anyTime}
      icon={Clock3}
      displayValue={props.value}
    >
      {(pick) => <TimeGrid value={props.value} minimumTime={minimumTime} onConfirm={pick} />}
    </PickerField>
  );
}

interface TimeGridProps {
  value: string;
  minimumTime?: string;
  onConfirm(value: string): void;
}

/** Mounted each time the sheet opens, so its draft always starts from the current value. */
function TimeGrid({ value, minimumTime, onConfirm }: TimeGridProps) {
  const { t } = useI18n();
  const [time, setTime] = useState(() => {
    if (value && (!minimumTime || value >= minimumTime)) return value;
    const next = firstAvailableTime(minimumTime ?? toTime(new Date()));
    return next ?? (minimumTime ? undefined : HOURS[0] + ":" + MINUTES[0]);
  });

  if (!time) return <p className="text-muted">{t.delivery.noTimeLeft}</p>;

  const [hour, minute] = time.split(":");

  function selectHour(nextHour: string) {
    const firstMinute = firstAvailableMinute(nextHour, minimumTime);
    if (!firstMinute) return;
    setTime(`${nextHour}:${minute > firstMinute ? minute : firstMinute}`);
  }

  return (
    <>
      <OptionGrid
        label={t.delivery.hours}
        options={HOURS}
        selected={hour}
        isDisabled={(option) => !firstAvailableMinute(option, minimumTime)}
        onSelect={selectHour}
      />
      <OptionGrid
        label={t.delivery.minutes}
        options={MINUTES}
        selected={minute}
        isDisabled={(option) => Boolean(minimumTime && `${hour}:${option}` < minimumTime)}
        onSelect={(option) => setTime(`${hour}:${option}`)}
      />
      <Button onClick={() => onConfirm(time)}>
        {t.done} · {time}
      </Button>
    </>
  );
}

interface OptionGridProps {
  label: string;
  options: string[];
  selected: string;
  isDisabled(option: string): boolean;
  onSelect(option: string): void;
}

function OptionGrid({ label, options, selected, isDisabled, onSelect }: OptionGridProps) {
  return (
    <div className="grid gap-2" role="group" aria-label={label}>
      <span className="text-sm text-muted" aria-hidden="true">
        {label}
      </span>
      <div className="grid grid-cols-6 gap-1.5">
        {options.map((option) => (
          <Button
            key={option}
            size="sm"
            variant={option === selected ? "primary" : "secondary"}
            aria-pressed={option === selected}
            disabled={isDisabled(option)}
            onClick={() => onSelect(option)}
          >
            {option}
          </Button>
        ))}
      </div>
    </div>
  );
}
