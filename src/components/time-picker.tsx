import { Clock3 } from "lucide-react";
import { PickerField, type PickerProps } from "@/components/picker-field";
import { TimeGrid } from "@/components/time-grid";
import { useI18n } from "@/i18n";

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
