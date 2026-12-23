import { useState, type ReactNode } from "react";
import { X, type LucideIcon } from "lucide-react";
import { Field, fieldControlProps } from "@/components/field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useTelegramSheet } from "@/hooks/use-telegram-sheet";
import { useI18n } from "@/i18n";
import { cn } from "@/lib/utils";

export interface PickerProps {
  id: string;
  value: string;
  error?: string;
  onChange(value: string): void;
}

interface PickerFieldProps extends PickerProps {
  label: string;
  title: string;
  placeholder: string;
  icon: LucideIcon;
  displayValue: string;
  /** Picker body. `pick` stores the value and closes the sheet. */
  children(pick: (value: string) => void): ReactNode;
}

/** A form field that opens a sheet to choose its value. */
export function PickerField({
  id,
  value,
  error,
  onChange,
  label,
  title,
  placeholder,
  icon,
  displayValue,
  children,
}: PickerFieldProps) {
  const { t } = useI18n();
  const [isOpen, setIsOpen] = useState(false);
  useTelegramSheet(isOpen, () => setIsOpen(false));
  const control = fieldControlProps(id, error);

  function pick(next: string) {
    onChange(next);
    setIsOpen(false);
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <Field id={id} label={label} icon={icon} error={error}>
        <DialogTrigger
          {...control}
          aria-labelledby={`${id}-label ${id}`}
          className={cn(control.className, "truncate", !value && "text-muted")}
        >
          {displayValue || placeholder}
        </DialogTrigger>
      </Field>
      <DialogContent>
        <div className="flex items-center justify-between">
          <DialogTitle>{title}</DialogTitle>
          <DialogClose asChild>
            <Button variant="ghost" size="icon" aria-label={t.close}>
              <X aria-hidden="true" />
            </Button>
          </DialogClose>
        </div>
        {children(pick)}
        {value && (
          <Button variant="ghost" size="sm" onClick={() => pick("")}>
            {t.clear}
          </Button>
        )}
      </DialogContent>
    </Dialog>
  );
}
