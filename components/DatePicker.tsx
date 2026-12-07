"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { CalendarDays, ChevronLeft, ChevronRight, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type DatePickerProps = {
  id?: string;
  "aria-describedby"?: string;
  value?: string;
  onChange?: (date: string) => void;
  name?: string;
  label?: string;
  placeholder?: string;
  minDate?: string;
  maxDate?: string;
  disabled?: boolean;
  required?: boolean;
  labelClassName?: string;
  triggerClassName?: string;
};

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function parseDate(value?: string): Date | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split("-").map(Number);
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

function toDateString(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function monthStart(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function formatDate(value: string) {
  const date = parseDate(value);
  if (!date) return "";
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function clampInitialDate(date: Date, minDate: Date | null, maxDate: Date | null) {
  if (minDate && date < minDate) return minDate;
  if (maxDate && date > maxDate) return maxDate;
  return date;
}

export default function DatePicker({
  id,
  "aria-describedby": describedBy,
  value,
  onChange,
  name,
  label,
  placeholder = "Choose a date",
  minDate,
  maxDate,
  disabled = false,
  required = false,
  labelClassName,
  triggerClassName,
}: DatePickerProps) {
  const generatedId = React.useId();
  const triggerId = id || `${generatedId}-trigger`;
  const calendarId = `${generatedId}-calendar`;
  const rootRef = React.useRef<HTMLDivElement>(null);
  const calendarRef = React.useRef<HTMLDivElement>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const [internalValue, setInternalValue] = React.useState("");
  const isControlled = value !== undefined;
  const selectedValue = isControlled ? value : internalValue;
  const selectedDate = parseDate(selectedValue);
  const min = parseDate(minDate);
  const max = parseDate(maxDate);
  const todayValue = toDateString(new Date());
  const today = parseDate(todayValue)!;
  const initialVisibleDate = clampInitialDate(selectedDate ?? today, min, max);
  const [visibleMonthState, setVisibleMonthState] = React.useState(() => ({
    value: selectedValue,
    month: monthStart(initialVisibleDate),
  }));
  const visibleMonth =
    visibleMonthState.value === selectedValue
      ? visibleMonthState.month
      : monthStart(clampInitialDate(selectedDate ?? today, min, max));
  const setVisibleMonth = (month: Date) =>
    setVisibleMonthState({ value: selectedValue, month });
  const [focusedDate, setFocusedDate] = React.useState(
    selectedValue || toDateString(initialVisibleDate),
  );
  const [open, setOpen] = React.useState(false);
  const [requiredError, setRequiredError] = React.useState(false);
  const [position, setPosition] = React.useState<{
    top: number;
    left: number;
    width: number;
  } | null>(null);

  React.useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        !rootRef.current?.contains(target) &&
        !calendarRef.current?.contains(target)
      ) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  React.useEffect(() => {
    if (!open) return;

    const reposition = () => {
      const rect = triggerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const margin = 8;
      const popupHeight = 380;
      const popupWidth = Math.min(320, window.innerWidth - margin * 2);
      const spaceBelow = window.innerHeight - rect.bottom;
      const spaceAbove = rect.top;
      const proposedTop =
        spaceBelow < popupHeight + margin && spaceAbove > spaceBelow
          ? rect.top - popupHeight - margin
          : rect.bottom + margin;
      const nextPosition = {
        top: Math.max(margin, Math.min(proposedTop, window.innerHeight - popupHeight - margin)),
        left: Math.max(margin, Math.min(rect.left, window.innerWidth - popupWidth - margin)),
        width: popupWidth,
      };
      setPosition((current) =>
        current?.top === nextPosition.top &&
        current.left === nextPosition.left &&
        current.width === nextPosition.width
          ? current
          : nextPosition,
      );
    };

    reposition();
    window.addEventListener("resize", reposition);
    window.addEventListener("scroll", reposition, true);

    requestAnimationFrame(() => {
      calendarRef.current
        ?.querySelector<HTMLButtonElement>(`[data-date="${focusedDate}"]`)
        ?.focus();
    });
    return () => {
      window.removeEventListener("resize", reposition);
      window.removeEventListener("scroll", reposition, true);
    };
  }, [open, focusedDate]);

  React.useEffect(() => {
    if (!required) return;
    const form = rootRef.current?.closest("form");
    if (!form) return;

    const handleSubmit = (event: SubmitEvent) => {
      if (parseDate(selectedValue)) {
        setRequiredError(false);
        return;
      }
      event.preventDefault();
      setRequiredError(true);
      triggerRef.current?.focus();
    };

    form.addEventListener("submit", handleSubmit, true);
    return () => form.removeEventListener("submit", handleSubmit, true);
  }, [required, selectedValue]);

  const commit = (nextValue: string) => {
    if (!isControlled) setInternalValue(nextValue);
    onChange?.(nextValue);
    setRequiredError(false);
    if (nextValue) {
      const date = parseDate(nextValue);
      if (date) {
        setVisibleMonth(monthStart(date));
        setFocusedDate(nextValue);
      }
    }
    setOpen(false);
    triggerRef.current?.focus();
  };

  const isDisabledDate = (date: Date) =>
    (min !== null && date < min) || (max !== null && date > max);

  const navigateToMonth = (year: number, month: number) => {
    const firstDay = new Date(year, month, 1);
    setVisibleMonth(firstDay);
    setFocusedDate(toDateString(firstDay));
  };

  const firstDay = monthStart(visibleMonth);
  const gridStart = new Date(
    firstDay.getFullYear(),
    firstDay.getMonth(),
    1 - firstDay.getDay(),
  );
  const days = Array.from({ length: 42 }, (_, index) => {
    const date = new Date(
      gridStart.getFullYear(),
      gridStart.getMonth(),
      gridStart.getDate() + index,
    );
    return { date, value: toDateString(date) };
  });
  const monthLabel = new Intl.DateTimeFormat("en", { month: "long" }).format(
    visibleMonth,
  );
  const firstYear = min?.getFullYear() ?? new Date().getFullYear() - 100;
  const lastYear = max?.getFullYear() ?? new Date().getFullYear() + 50;
  const years = Array.from(
    { length: Math.max(1, lastYear - firstYear + 1) },
    (_, index) => firstYear + index,
  );

  const moveFocusedDate = (offset: number) => {
    const current = parseDate(focusedDate) ?? selectedDate ?? today;
    const next = new Date(
      current.getFullYear(),
      current.getMonth(),
      current.getDate() + offset,
    );
    if (isDisabledDate(next)) return;
    setFocusedDate(toDateString(next));
    setVisibleMonth(monthStart(next));
    requestAnimationFrame(() => {
      calendarRef.current
        ?.querySelector<HTMLButtonElement>(`[data-date="${toDateString(next)}"]`)
        ?.focus();
    });
  };

  return (
    <div ref={rootRef} className="relative w-full">
      {label ? (
        <label
          htmlFor={triggerId}
          className={cn("mb-1.5 block text-sm font-medium text-foreground", labelClassName)}
        >
          {label}
          {required ? <span className="ml-1 text-destructive" aria-hidden="true">*</span> : null}
        </label>
      ) : null}

      <input type="hidden" name={name} value={selectedValue} />
      <div className="relative">
        <button
          ref={triggerRef}
          id={triggerId}
          type="button"
          disabled={disabled}
          aria-label={label || placeholder}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={calendarId}
          aria-describedby={[
            describedBy,
            requiredError ? `${generatedId}-error` : undefined,
          ].filter(Boolean).join(" ") || undefined}
          onClick={() => {
            const focusDate = selectedDate && !isDisabledDate(selectedDate)
              ? selectedDate
              : initialVisibleDate;
            setFocusedDate(toDateString(focusDate));
            setOpen((current) => !current);
          }}
          className={cn(
            "flex h-11 w-full items-center gap-3 rounded-lg border border-input bg-background px-3 text-left text-sm text-foreground shadow-sm outline-none transition focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30",
            selectedValue ? "pr-11" : "",
            disabled && "cursor-not-allowed opacity-50",
            requiredError && "border-destructive focus-visible:ring-destructive/20",
            triggerClassName,
          )}
        >
          <CalendarDays className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <span className={cn("truncate", !selectedValue && "text-muted-foreground")}>
            {selectedValue ? formatDate(selectedValue) : placeholder}
          </span>
        </button>
        {selectedValue ? (
          <button
            type="button"
            aria-label="Clear date"
            onClick={() => commit("")}
            disabled={disabled}
            className="absolute right-2 top-1/2 inline-flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      {requiredError ? (
        <p id={`${generatedId}-error`} className="mt-1 text-xs text-destructive" role="alert">
          {label || "This date"} is required.
        </p>
      ) : null}

      {open && !disabled && position
        ? createPortal(
        <div
          ref={calendarRef}
          id={calendarId}
          role="dialog"
          aria-label="Choose a date"
          style={{ top: position.top, left: position.left, width: position.width }}
          className="fixed z-50 rounded-xl border border-border bg-popover p-3 text-popover-foreground shadow-xl"
        >
          <div className="mb-3 flex items-center justify-between gap-1">
            <button
              type="button"
              aria-label="Previous month"
              onClick={() => navigateToMonth(visibleMonth.getFullYear(), visibleMonth.getMonth() - 1)}
              className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ChevronLeft className="size-4" aria-hidden="true" />
            </button>
            <div className="flex min-w-0 items-center gap-1.5">
              <label className="sr-only" htmlFor={`${generatedId}-month`}>Month</label>
              <select
                id={`${generatedId}-month`}
                aria-label="Month"
                value={visibleMonth.getMonth()}
                onChange={(event) => navigateToMonth(visibleMonth.getFullYear(), Number(event.target.value))}
                className="h-9 min-w-0 rounded-md border border-input bg-background px-2 text-sm font-medium text-foreground outline-none focus:border-ring focus:ring-2 focus:ring-ring/30"
              >
                {Array.from({ length: 12 }, (_, month) => (
                  <option key={month} value={month}>
                    {new Intl.DateTimeFormat("en", { month: "long" }).format(new Date(2020, month, 1))}
                  </option>
                ))}
              </select>
              <label className="sr-only" htmlFor={`${generatedId}-year`}>Year</label>
              <select
                id={`${generatedId}-year`}
                aria-label="Year"
                value={visibleMonth.getFullYear()}
                onChange={(event) => navigateToMonth(Number(event.target.value), visibleMonth.getMonth())}
                className="h-9 w-24 rounded-md border border-input bg-background px-2 text-sm font-medium text-foreground outline-none focus:border-ring focus:ring-2 focus:ring-ring/30"
              >
                {years.map((year) => <option key={year} value={year}>{year}</option>)}
              </select>
            </div>
            <button
              type="button"
              aria-label="Next month"
              onClick={() => navigateToMonth(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1)}
              className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ChevronRight className="size-4" aria-hidden="true" />
            </button>
          </div>

          <div role="grid" aria-label={`${monthLabel} ${visibleMonth.getFullYear()}`}>
            <div role="row" className="mb-1 grid grid-cols-7">
              {WEEKDAYS.map((weekday) => (
                <div
                  key={weekday}
                  role="columnheader"
                  aria-label={weekday}
                  className="flex h-8 items-center justify-center text-xs font-medium text-muted-foreground"
                >
                  {weekday}
                </div>
              ))}
            </div>
            {Array.from({ length: 6 }, (_, week) => (
              <div role="row" key={week} className="grid grid-cols-7">
                {days.slice(week * 7, week * 7 + 7).map(({ date, value: dateValue }) => {
                  const isSelected = dateValue === selectedValue;
                  const isToday = dateValue === todayValue;
                  const isOutsideMonth = date.getMonth() !== visibleMonth.getMonth();
                  const dateDisabled = isDisabledDate(date);

                  return (
                    <div role="gridcell" key={dateValue} aria-selected={isSelected}>
                      <button
                        type="button"
                        data-date={dateValue}
                        aria-label={new Intl.DateTimeFormat("en", {
                          weekday: "long",
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        }).format(date)}
                        aria-current={isToday ? "date" : undefined}
                        aria-pressed={isSelected}
                        disabled={dateDisabled}
                        tabIndex={dateValue === focusedDate ? 0 : -1}
                        onFocus={() => setFocusedDate(dateValue)}
                        onClick={() => commit(dateValue)}
                        onKeyDown={(event) => {
                          const offsets: Record<string, number> = {
                            ArrowLeft: -1,
                            ArrowRight: 1,
                            ArrowUp: -7,
                            ArrowDown: 7,
                          };
                          const offset = offsets[event.key];
                          if (offset !== undefined) {
                            event.preventDefault();
                            moveFocusedDate(offset);
                          }
                        }}
                        className={cn(
                          "mx-auto flex size-9 items-center justify-center rounded-lg text-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring",
                          isSelected && "bg-primary font-semibold text-primary-foreground hover:bg-primary/90",
                          !isSelected && isToday && "border border-primary font-semibold text-primary",
                          !isSelected && !isToday && !isOutsideMonth && "text-foreground hover:bg-accent",
                          isOutsideMonth && !isSelected && "text-muted-foreground hover:bg-accent",
                          dateDisabled && "cursor-not-allowed opacity-35 hover:bg-transparent",
                        )}
                      >
                        {date.getDate()}
                      </button>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
            <button
              type="button"
              onClick={() => !isDisabledDate(today) && commit(todayValue)}
              disabled={isDisabledDate(today)}
              className="rounded-md px-2.5 py-1.5 text-sm font-medium text-primary transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => commit("")}
              disabled={!selectedValue}
              className="rounded-md px-2.5 py-1.5 text-sm font-medium text-muted-foreground transition hover:bg-accent hover:text-accent-foreground disabled:cursor-not-allowed disabled:opacity-40"
            >
              Clear
            </button>
          </div>
        </div>,
        document.body,
      ) : null}
    </div>
  );
}
