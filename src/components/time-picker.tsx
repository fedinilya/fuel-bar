import { useEffect, useRef, useState } from "react";
import { Clock3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

interface TimePickerProps {
  value: string;
  minimumTime?: string;
  onChange(value: string): void;
}

const HOURS = Array.from({ length: 24 }, (_, hour) => String(hour).padStart(2, "0"));
const MINUTES = Array.from({ length: 60 }, (_, minute) => String(minute).padStart(2, "0"));

function getLocalTime() {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
}

function TimePicker({ value, minimumTime, onChange }: TimePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [hour, setHour] = useState("");
  const [minute, setMinute] = useState("");
  const selectedHourRef = useRef<HTMLButtonElement>(null);
  const selectedMinuteRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    selectedHourRef.current?.scrollIntoView({ block: "center" });
    selectedMinuteRef.current?.scrollIntoView({ block: "center" });
  }, [isOpen]);

  function handleOpenChange(open: boolean) {
    if (open) {
      const initialTime = value || minimumTime || getLocalTime();
      const [initialHour, initialMinute] = initialTime.split(":");
      setHour(initialHour);
      setMinute(initialMinute);
    }
    setIsOpen(open);
  }

  const selectedTime = hour && minute ? `${hour}:${minute}` : "";
  const canConfirm = Boolean(selectedTime) && (!minimumTime || selectedTime >= minimumTime);

  return (
    <Popover open={isOpen} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className="time-picker-trigger"
          aria-labelledby="deliveryTimeLabel"
          aria-haspopup="dialog"
          aria-expanded={isOpen}
        >
          <Clock3 aria-hidden="true" />
          {value || "Выбрать время"}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="time-picker-popup w-64 p-3">
        <div className="time-picker-columns">
          <div className="time-picker-column">
            <span className="time-picker-heading">Часы</span>
            <div className="time-picker-options" role="group" aria-label="Часы">
              {HOURS.map((option) => (
                <Button
                  key={option}
                  type="button"
                  size="sm"
                  variant={hour === option ? "default" : "ghost"}
                  className="time-picker-option"
                  aria-pressed={hour === option}
                  ref={hour === option ? selectedHourRef : undefined}
                  disabled={Boolean(minimumTime && option < minimumTime.slice(0, 2))}
                  onClick={() => setHour(option)}
                >
                  {option}
                </Button>
              ))}
            </div>
          </div>
          <div className="time-picker-column">
            <span className="time-picker-heading">Минуты</span>
            <div className="time-picker-options" role="group" aria-label="Минуты">
              {MINUTES.map((option) => {
                const isBeforeMinimum =
                  Boolean(minimumTime) &&
                  hour === minimumTime?.slice(0, 2) &&
                  option < (minimumTime?.slice(3) ?? "00");
                return (
                  <Button
                    key={option}
                    type="button"
                    size="sm"
                    variant={minute === option ? "default" : "ghost"}
                    className="time-picker-option"
                    aria-pressed={minute === option}
                    ref={minute === option ? selectedMinuteRef : undefined}
                    disabled={isBeforeMinimum}
                    onClick={() => setMinute(option)}
                  >
                    {option}
                  </Button>
                );
              })}
            </div>
          </div>
        </div>
        <div className="time-picker-actions">
          {value && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => {
                onChange("");
                setIsOpen(false);
              }}
            >
              Очистить
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            disabled={!canConfirm}
            onClick={() => {
              onChange(selectedTime);
              setIsOpen(false);
            }}
          >
            Готово
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

export { TimePicker };
