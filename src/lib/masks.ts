export function maskPhone(value: string) {
  const digits = value.replace(/\D/g, "");
  if (!digits) return "";

  let nationalDigits = digits;
  if (digits.startsWith("380") || digits.startsWith("38")) {
    nationalDigits = digits.slice(2);
  } else if (!digits.startsWith("0")) {
    nationalDigits = `0${digits}`;
  }
  nationalDigits = nationalDigits.slice(0, 10);

  let formatted = `+38 (${nationalDigits.slice(0, 3)}`;
  if (nationalDigits.length >= 3) formatted += ")";
  if (nationalDigits.length > 3) formatted += ` ${nationalDigits.slice(3, 6)}`;
  if (nationalDigits.length > 6) formatted += `-${nationalDigits.slice(6, 8)}`;
  if (nationalDigits.length > 8) formatted += `-${nationalDigits.slice(8, 10)}`;
  return formatted;
}

export function isValidTimeMask(value: string) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function isoToLocalDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;

  const [, yearText, monthText, dayText] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

export function localDateToIso(date: Date) {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function formatDateWithoutYear(value: string) {
  const date = isoToLocalDate(value);
  if (!date) return "";
  const pad = (part: number) => String(part).padStart(2, "0");
  return `${pad(date.getDate())}.${pad(date.getMonth() + 1)}`;
}
