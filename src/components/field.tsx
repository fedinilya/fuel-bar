import type { ComponentProps, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface FieldProps {
  /** Id of the control inside; the label and the error text are tied to it. */
  id: string;
  label: string;
  icon: LucideIcon;
  required?: boolean;
  error?: string;
  children: ReactNode;
}

/** The shared look of every form control: icon, small label on top, value below, error under it. */
export function Field({ id, label, icon: Icon, required, error, children }: FieldProps) {
  return (
    <div className="grid min-w-0 content-start gap-1.5">
      <label
        htmlFor={id}
        className={cn(
          "flex min-h-16 cursor-text items-start gap-3 rounded-2xl border bg-field px-3.5 py-2.5 transition-colors focus-within:border-accent",
          error ? "animate-shake border-danger" : "border-transparent hover:border-line",
        )}
      >
        <Icon className="mt-3 size-5 shrink-0 text-accent" aria-hidden="true" />
        <span className="grid min-w-0 flex-1 gap-0.5">
          <span id={`${id}-label`} className="text-xs text-muted">
            {label}
            {required && (
              <span className="text-accent" aria-hidden="true">
                {" *"}
              </span>
            )}
          </span>
          {children}
        </span>
      </label>
      {error && (
        <p id={`${id}-error`} role="alert" className="px-1 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

/** Classes and ARIA attributes for a control placed inside a Field. 16px text stops iOS zooming in. */
export function fieldControlProps(id: string, error?: string) {
  return {
    id,
    className:
      "w-full min-w-0 bg-transparent text-left text-base leading-6 outline-none placeholder:text-muted/90",
    "aria-invalid": Boolean(error),
    "aria-describedby": error ? `${id}-error` : undefined,
  };
}

type FieldOwnProps = Omit<FieldProps, "children">;

export function TextField({
  id,
  label,
  icon,
  error,
  required,
  ...props
}: FieldOwnProps & Omit<ComponentProps<"input">, keyof FieldOwnProps>) {
  return (
    <Field {...{ id, label, icon, error, required }}>
      <input required={required} {...props} {...fieldControlProps(id, error)} />
    </Field>
  );
}

export function TextAreaField({
  id,
  label,
  icon,
  error,
  required,
  ...props
}: FieldOwnProps & Omit<ComponentProps<"textarea">, keyof FieldOwnProps>) {
  const control = fieldControlProps(id, error);
  return (
    <Field {...{ id, label, icon, error, required }}>
      <textarea
        required={required}
        rows={2}
        {...props}
        {...control}
        className={cn(control.className, "field-sizing-content max-h-40 min-h-12 resize-none")}
      />
    </Field>
  );
}
