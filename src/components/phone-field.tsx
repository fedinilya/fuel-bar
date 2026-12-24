import { Phone } from "lucide-react";
// Registers only the pattern mask; the package root pulls in every mask type.
import "imask/esm/masked/pattern";
import IMaskInput from "react-imask/esm/input";
import { Field, fieldControlProps } from "@/components/field";
import { PHONE_MASK, PHONE_PLACEHOLDER } from "@/lib/phone";

interface PhoneFieldProps {
  id: string;
  label: string;
  value: string;
  error?: string;
  onChange(value: string): void;
}

export function PhoneField({ id, label, value, error, onChange }: PhoneFieldProps) {
  return (
    <Field id={id} label={label} icon={Phone} error={error} required>
      <IMaskInput
        {...fieldControlProps(id, error)}
        mask={PHONE_MASK}
        value={value}
        onAccept={(next: string) => onChange(next)}
        type="tel"
        autoComplete="tel"
        placeholder={PHONE_PLACEHOLDER}
        required
      />
    </Field>
  );
}
