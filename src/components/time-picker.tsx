import { useState } from "react";
import { Clock3 } from "lucide-react";
import { PickerField, type PickerProps } from "@/components/picker-field";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n";
import { firstAvailableMinute, firstAvailableTime, HOURS, MINUTES, toTime } from "@/lib/date-time";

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
      {(pick) => <TimeGrid value={props.value} minimumTime={minimumTime} onPick={pick} />}
    </PickerField>
  );
}

interface TimeGridProps {
  value: string;
  minimumTime?: string;
  onPick(value: string): void;
}

/** Hour first, then minutes; choosing the minutes finishes. Mounted each time the sheet opens. */
function TimeGrid({ value, minimumTime, onPick }: TimeGridProps) {
  const { t } = useI18n();
  const hours = HOURS.filter((option) => firstAvailableMinute(option, minimumTime));
  const [chosenHour, setHour] = useState(
    () => (value || firstAvailableTime(toTime(new Date())))?.split(":")[0],
  );

  if (hours.length === 0) return <p className="text-muted">{t.delivery.noTimeLeft}</p>;

  const hour = chosenHour && hours.includes(chosenHour) ? chosenHour : hours[0];

  return (
    <>
      <OptionGrid label={t.delivery.hours} options={hours} selected={hour} onSelect={setHour} />
      <OptionGrid
        label={t.delivery.minutes}
        options={MINUTES.map((minute) => `${hour}:${minute}`)}
        selected={value}
        isDisabled={(time) => Boolean(minimumTime && time < minimumTime)}
        onSelect={onPick}
      />
    </>
  );
}

interface OptionGridProps {
  label: string;
  options: string[];
  selected: string;
  isDisabled?(option: string): boolean;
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
            aria-label={option}
            aria-pressed={option === selected}
            disabled={isDisabled?.(option)}
            onClick={() => onSelect(option)}
          >
            {/* Minute options are full times, `14:05`, but only the minutes are shown. */}
            {option.slice(-2)}
          </Button>
        ))}
      </div>
    </div>
  );
}
