import { DayPicker, type DayPickerProps } from "react-day-picker";

const navButton =
  "inline-flex size-11 items-center justify-center rounded-xl text-foreground hover:bg-field disabled:pointer-events-none disabled:opacity-30 aria-disabled:pointer-events-none aria-disabled:opacity-30";

export function Calendar(props: DayPickerProps) {
  return (
    <DayPicker
      showOutsideDays
      classNames={{
        months: "relative",
        month: "grid gap-2",
        month_caption: "flex h-11 items-center justify-center",
        caption_label: "font-semibold capitalize",
        nav: "absolute inset-x-0 top-0 flex justify-between",
        button_previous: navButton,
        button_next: navButton,
        chevron: "size-5 fill-current",
        month_grid: "w-full table-fixed border-collapse",
        weekday: "h-8 text-xs font-medium text-muted",
        day: "p-0 text-center",
        day_button:
          "inline-flex size-11 items-center justify-center rounded-xl text-sm font-medium tabular-nums hover:bg-field disabled:pointer-events-none",
        today: "[&>button]:ring-1 [&>button]:ring-accent/60 [&>button]:ring-inset",
        selected: "[&>button]:bg-primary [&>button]:text-white [&>button]:hover:bg-primary-hover",
        outside: "opacity-40",
        disabled: "opacity-30",
      }}
      {...props}
    />
  );
}
