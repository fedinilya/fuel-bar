// Also used by the backend, so it must not import browser code or "@/" aliases.

export const MINUTE_STEP = 5;

/** Hours when orders can be delivered, both included. */
const DELIVERY_HOURS = { first: 0, last: 23 };

const pad = (value: number) => String(value).padStart(2, "0");

export const HOURS = Array.from(
  { length: DELIVERY_HOURS.last - DELIVERY_HOURS.first + 1 },
  (_, index) => pad(DELIVERY_HOURS.first + index),
);
export const MINUTES = Array.from({ length: 60 / MINUTE_STEP }, (_, index) =>
  pad(index * MINUTE_STEP),
);

/** Local calendar date as `YYYY-MM-DD`. */
export function toIsoDate(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Local wall-clock time as `HH:MM`. */
export function toTime(date: Date) {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Parses `YYYY-MM-DD` as a local date; returns undefined for impossible dates. */
export function parseIsoDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return undefined;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return toIsoDate(date) === value ? date : undefined;
}

export function addDays(date: Date, days: number) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

/** First selectable minute of the hour that is not before `minimumTime`. */
export function firstAvailableMinute(hour: string, minimumTime = "00:00") {
  return MINUTES.find((minute) => `${hour}:${minute}` >= minimumTime);
}

/** First selectable `HH:MM` slot that is not before `minimumTime`, if the day has one left. */
export function firstAvailableTime(minimumTime = "00:00") {
  for (const hour of HOURS) {
    const minute = firstAvailableMinute(hour, minimumTime);
    if (minute) return `${hour}:${minute}`;
  }
  return undefined;
}
