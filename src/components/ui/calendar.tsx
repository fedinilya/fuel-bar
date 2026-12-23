import { DayPicker, type DayPickerProps } from "react-day-picker";
import { cn } from "@/lib/utils";

function Calendar({ className, classNames, ...props }: DayPickerProps) {
  return (
    <DayPicker
      showOutsideDays
      className={cn("calendar-root", className)}
      classNames={{
        months: "flex flex-col gap-4",
        month: "flex w-full flex-col gap-4",
        month_caption: "relative z-0 flex h-9 items-center justify-center",
        caption_label: "text-sm font-semibold",
        nav: "absolute inset-x-0 top-0 z-20 flex h-9 items-center justify-between",
        button_previous:
          "calendar-nav-button calendar-nav-button-previous relative z-10 inline-flex size-8 items-center justify-center",
        button_next:
          "calendar-nav-button calendar-nav-button-next relative z-10 inline-flex size-8 items-center justify-center",
        month_grid: "w-full border-collapse",
        weekdays: "flex",
        weekday: "w-9 text-center text-xs font-normal text-muted-foreground",
        week: "mt-1 flex w-full",
        day: "relative size-9 p-0 text-center text-sm",
        day_button: "calendar-day-button inline-flex size-9 items-center justify-center rounded-full",
        selected: "calendar-day-selected",
        today: "calendar-day-today",
        outside: "calendar-day-outside",
        disabled: "calendar-day-disabled",
        hidden: "invisible",
        ...classNames,
      }}
      {...props}
    />
  );
}

export { Calendar };
