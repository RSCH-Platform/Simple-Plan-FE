import { useEffect, useRef, useState } from "react";

import {
  IconAlertCircle,
  IconCalendar,
  IconChevronDown,
  IconChevronLeft,
  IconChevronRight,
} from "@tabler/icons-react";

import { DayPicker, type DateRange } from "react-day-picker";
import { format, parseISO } from "date-fns";
import { id } from "date-fns/locale";
import { cn } from "@/lib/utils";

import "react-day-picker/style.css";

type DateRangeValue = {
  start: string;
  end: string;
};

export interface DateInputProps {
  value?: string;
  onChange?: (value: string) => void;

  variant?: "date" | "datetime" | "range" | "month" | "single";
  appearance?: "default" | "primary";

  startValue?: string;
  endValue?: string;
  onRangeChange?: (range: DateRangeValue) => void;

  className?: string;
  triggerClassName?: string;

  required?: boolean;
  error?: string;
  disabled?: boolean;
  invalid?: boolean;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

// =====================================
// INPUT STYLING
// =====================================

const inputBaseClassName = `
  flex w-full items-center
  rounded-md border
  text-left text-sm outline-none
  transition-colors duration-150

  border-slate-200 dark:border-slate-600

  hover:border-slate-400
  dark:hover:border-slate-400

  focus:border-slate-400
  dark:focus:border-slate-400
  focus:ring-2 focus:ring-slate-400/10
  dark:focus:ring-slate-400/15

  disabled:cursor-not-allowed
  disabled:opacity-50
`;

function getBorderClassName(isOpen: boolean, invalid: boolean) {
  if (invalid) {
    return `
      border-danger-500
      hover:border-danger-500
      focus:border-danger-500
      dark:border-red-400
      dark:hover:border-red-400
      dark:focus:border-red-400
    `;
  }

  if (isOpen) {
    return "border-slate-400 dark:border-slate-400";
  }

  return "border-slate-200 dark:border-slate-600";
}

function getTextClassName(hasValue: boolean, isPrimary: boolean) {
  if (hasValue) {
    return cn("text-text-title", isPrimary ? "dark:text-white" : "dark:text-slate-100");
  }

  return cn("text-slate-500", isPrimary ? "dark:text-slate-200" : "dark:text-slate-400");
}

// =====================================
// CALENDAR STYLING
// =====================================

const calendarClassName = `
  date-range-calendar

  text-slate-700
  dark:text-slate-200

  [--rdp-accent-color:#2563eb]
  [--rdp-accent-background-color:#dbeafe]
  [--rdp-selected-border:2px_solid_#2563eb]

  [--rdp-range_middle-background-color:#dbeafe]
  [--rdp-range_middle-color:#1d4ed8]
  [--rdp-range_start-color:#ffffff]
  [--rdp-range_end-color:#ffffff]
  [--rdp-range_start-date-background-color:#2563eb]
  [--rdp-range_end-date-background-color:#2563eb]

  dark:[--rdp-accent-color:#60a5fa]
  dark:[--rdp-accent-background-color:#1e3a5f]
  dark:[--rdp-range_middle-background-color:#1e3a5f]
  dark:[--rdp-range_middle-color:#bfdbfe]

  [&_.rdp-caption_label]:font-semibold
  [&_.rdp-caption_label]:text-slate-800
  dark:[&_.rdp-caption_label]:text-slate-100

  [&_.rdp-weekday]:font-normal
  [&_.rdp-weekday]:text-slate-500
  dark:[&_.rdp-weekday]:text-slate-400

  [&_.rdp-chevron]:fill-blue-600
  dark:[&_.rdp-chevron]:fill-blue-400

  [&_.rdp-day_button]:rounded-full
  [&_.rdp-day_button]:transition-colors

  [&_.rdp-day:not(.rdp-selected):not(.rdp-disabled)_.rdp-day_button:hover]:bg-blue-50
  dark:[&_.rdp-day:not(.rdp-selected):not(.rdp-disabled)_.rdp-day_button:hover]:bg-slate-700

  [&_.rdp-today:not(.rdp-selected)]:text-blue-600
  dark:[&_.rdp-today:not(.rdp-selected)]:text-blue-400

  [&_.rdp-outside]:text-slate-400
  dark:[&_.rdp-outside]:text-slate-500

  [&_.rdp-selected:not(.rdp-range_middle)_.rdp-day_button]:bg-blue-600!
  [&_.rdp-selected:not(.rdp-range_middle)_.rdp-day_button]:border-blue-600!
  [&_.rdp-selected:not(.rdp-range_middle)_.rdp-day_button]:text-white!
  [&_.rdp-selected:not(.rdp-range_middle)_.rdp-day_button]:rounded-full!
  [&_.rdp-selected:not(.rdp-range_middle)_.rdp-day_button]:font-semibold

  [&_.rdp-selected:not(.rdp-range_middle)_.rdp-day_button:hover]:bg-blue-700!

  dark:[&_.rdp-selected:not(.rdp-range_middle)_.rdp-day_button]:bg-blue-600!
  dark:[&_.rdp-selected:not(.rdp-range_middle)_.rdp-day_button:hover]:bg-blue-700!

  [&_.rdp-range_middle_.rdp-day_button]:bg-transparent!
  [&_.rdp-range_middle_.rdp-day_button]:border-transparent!
  [&_.rdp-range_middle_.rdp-day_button]:text-blue-700!
  dark:[&_.rdp-range_middle_.rdp-day_button]:text-blue-200!

  [&_.rdp-disabled]:opacity-35
`;

const calendarPopupClassName = `
  absolute left-0 top-full z-50 mt-2
  w-max max-w-[calc(100vw-2rem)]
  overflow-x-auto rounded-lg
  border border-slate-200
  bg-white p-2 text-slate-800
  shadow-lg

  dark:border-slate-600
  dark:bg-slate-800
  dark:text-slate-200
  dark:shadow-black/30
`;

const calendarFooterClassName = `
  mt-3 flex items-center
  justify-between gap-3
  border-t border-slate-200 pt-3
  dark:border-slate-600
`;

const clearButtonClassName = `
  text-xs text-slate-600
  transition-colors
  hover:text-slate-900
  dark:text-slate-300
  dark:hover:text-white
`;

const cancelButtonClassName = `
  rounded-md px-3 py-1.5
  text-xs text-slate-600
  transition-colors
  hover:bg-slate-100
  dark:text-slate-300
  dark:hover:bg-slate-700
`;

const applyButtonClassName = `
  rounded-md bg-blue-600
  px-3 py-1.5 text-xs
  font-medium text-white
  transition-colors
  hover:bg-blue-700
  dark:bg-blue-600
  dark:hover:bg-blue-700
  disabled:cursor-not-allowed
  disabled:opacity-40
`;

// =====================================
// DATE HELPERS
// =====================================

function toDate(value?: string): Date | undefined {
  if (!value) return undefined;

  const parsed = parseISO(value);

  return Number.isNaN(parsed.getTime()) ? undefined : parsed;
}

function toInputValue(date?: Date): string {
  return date ? format(date, "yyyy-MM-dd") : "";
}

function formatDateLabel(value?: string): string {
  const date = toDate(value);

  return date ? format(date, "dd MMM yyyy", { locale: id }) : "";
}

function formatMonthLabel(value: string): string {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(value)) {
    return "";
  }

  const [year, month] = value.split("-");

  return `${MONTHS[Number(month) - 1]} ${year}`;
}

// =====================================
// ERROR MESSAGE
// =====================================

function ErrorMessage({ error }: { error?: string }) {
  if (!error) return null;

  return (
    <small className="mt-1 flex items-center gap-1 text-xs text-danger-500 dark:text-red-400">
      <IconAlertCircle size={14} />
      <span>{error}</span>
    </small>
  );
}

// =====================================
// CALENDAR FOOTER
// =====================================

interface CalendarFooterProps {
  onClear: () => void;
  onCancel: () => void;
  onApply: () => void;
  disabled?: boolean;
}

function CalendarFooter({ onClear, onCancel, onApply, disabled = false }: CalendarFooterProps) {
  return (
    <div className={calendarFooterClassName}>
      <button type="button" onClick={onClear} className={clearButtonClassName}>
        Hapus pilihan
      </button>

      <div className="flex gap-2">
        <button type="button" onClick={onCancel} className={cancelButtonClassName}>
          Batal
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={onApply}
          className={applyButtonClassName}
        >
          Terapkan
        </button>
      </div>
    </div>
  );
}

// =====================================
// DATE INPUT COMPONENT
// =====================================

export default function DateInput({
  value = "",
  onChange,
  variant = "date",
  appearance = "default",
  startValue = "",
  endValue = "",
  onRangeChange,
  className,
  triggerClassName,
  required = false,
  error,
  disabled = false,
  invalid = false,
}: DateInputProps) {
  const [isOpen, setIsOpen] = useState(false);

  const [draftRange, setDraftRange] = useState<DateRange | undefined>();

  const [draftDate, setDraftDate] = useState<Date | undefined>();

  const [displayYear, setDisplayYear] = useState(() => {
    const selectedYear = Number(value.slice(0, 4));

    return selectedYear || new Date().getFullYear();
  });

  const wrapperRef = useRef<HTMLDivElement>(null);

  const hasError = Boolean(error || invalid);

  const isPrimary = appearance === "primary";

  const appearanceClassName = isPrimary
    ? "bg-primary-50 dark:bg-primary-600"
    : "bg-white dark:bg-slate-800";

  const iconClassName = cn(
    "shrink-0 text-slate-500",
    isPrimary ? "dark:text-white/80" : "dark:text-slate-400",
  );

  // =====================================
  // CLOSE POPUP
  // =====================================

  useEffect(() => {
    if (!isOpen) return;

    function handleOutsideClick(event: PointerEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    document.addEventListener("pointerdown", handleOutsideClick);

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("pointerdown", handleOutsideClick);

      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  // =====================================
  // SINGLE / RANGE MODE
  // =====================================

  if (variant === "single" || variant === "range") {
    const isRange = variant === "range";

    const displayValue = isRange
      ? startValue && endValue
        ? `${formatDateLabel(startValue)} – ${formatDateLabel(endValue)}`
        : startValue
          ? `${formatDateLabel(startValue)} – Pilih tanggal akhir`
          : endValue
            ? `Sampai ${formatDateLabel(endValue)}`
            : ""
      : formatDateLabel(value);

    const placeholder = isRange ? "Pilih rentang tanggal" : "Pilih tanggal";

    const canApply = isRange
      ? (!draftRange?.from && !draftRange?.to && !required) ||
        Boolean(draftRange?.from && draftRange?.to)
      : !required || Boolean(draftDate);

    const handleOpen = () => {
      if (!isOpen) {
        if (isRange) {
          setDraftRange(
            startValue || endValue
              ? {
                  from: toDate(startValue),
                  to: toDate(endValue),
                }
              : undefined,
          );
        } else {
          setDraftDate(toDate(value));
        }
      }

      setIsOpen((current) => !current);
    };

    const handleClear = () => {
      if (isRange) {
        setDraftRange(undefined);
      } else {
        setDraftDate(undefined);
      }
    };

    const handleApply = () => {
      if (isRange) {
        onRangeChange?.({
          start: toInputValue(draftRange?.from),
          end: toInputValue(draftRange?.to),
        });
      } else {
        onChange?.(toInputValue(draftDate));
      }

      setIsOpen(false);
    };

    return (
      <div
        ref={wrapperRef}
        className={cn("relative", isRange ? "max-w-full shrink-0" : "w-full min-w-0", className)}
      >
        <div className="relative">
          {/* INPUT TRIGGER */}
          <button
            type="button"
            disabled={disabled}
            aria-expanded={isOpen}
            aria-haspopup="dialog"
            aria-label={placeholder}
            aria-invalid={hasError}
            onClick={handleOpen}
            className={cn(
              inputBaseClassName,
              appearanceClassName,
              isRange ? "min-h-10 py-2" : "h-11",
              "justify-between gap-2 px-3",
              getBorderClassName(isOpen, hasError),
              triggerClassName,
            )}
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <IconCalendar size={17} strokeWidth={1.8} className={iconClassName} />

              <span
                className={cn(
                  isRange ? "whitespace-normal" : "truncate",

                  getTextClassName(Boolean(displayValue), isPrimary),
                )}
              >
                {displayValue || placeholder}
              </span>
            </span>

            <IconChevronDown
              size={17}
              strokeWidth={1.8}
              className={cn(
                iconClassName,
                "transition-transform duration-200",
                isOpen && "rotate-180",
              )}
            />
          </button>

          {/* CALENDAR POPUP */}
          {isOpen && !disabled && (
            <div role="dialog" aria-label={placeholder} className={calendarPopupClassName}>
              {isRange ? (
                <DayPicker
                  mode="range"
                  selected={draftRange}
                  onSelect={setDraftRange}
                  defaultMonth={toDate(startValue) ?? toDate(endValue) ?? new Date()}
                  numberOfMonths={1}
                  pagedNavigation
                  showOutsideDays
                  locale={id}
                  className={calendarClassName}
                  modifiersClassNames={{
                    range_start:
                      "[&>button]:bg-blue-600! [&>button]:text-white! [&>button]:border-transparent! [&>button]:rounded-full!",

                    range_end:
                      "[&>button]:bg-blue-600! [&>button]:text-white! [&>button]:border-transparent! [&>button]:rounded-full!",

                    range_middle:
                      "bg-primary-50! dark:bg-blue-600/25! [&>button]:border-transparent!",
                  }}
                  disabled={{
                    before: new Date(2000, 0, 1),
                  }}
                />
              ) : (
                <DayPicker
                  mode="single"
                  selected={draftDate}
                  onSelect={setDraftDate}
                  defaultMonth={toDate(value) ?? new Date()}
                  numberOfMonths={1}
                  showOutsideDays
                  locale={id}
                  className={calendarClassName}
                  modifiersClassNames={{
                    selected:
                      "[&>button]:bg-blue-600! [&>button]:text-white! [&>button]:border-transparent! [&>button]:rounded-full!",
                  }}
                  disabled={{
                    before: new Date(2000, 0, 1),
                  }}
                />
              )}

              <CalendarFooter
                onClear={handleClear}
                onCancel={() => setIsOpen(false)}
                disabled={!canApply}
                onApply={handleApply}
              />
            </div>
          )}
        </div>

        <ErrorMessage error={error} />
      </div>
    );
  }

  // =====================================
  // MONTH MODE
  // =====================================

  if (variant === "month") {
    const selectedMonth = value ? Number(value.slice(5, 7)) - 1 : -1;

    const selectedYear = value ? Number(value.slice(0, 4)) : null;

    const displayValue = formatMonthLabel(value);

    const handleOpen = () => {
      if (disabled) return;

      if (!isOpen) {
        setDisplayYear(selectedYear || new Date().getFullYear());
      }

      setIsOpen((current) => !current);
    };

    const handleMonthSelect = (monthIndex: number) => {
      const month = String(monthIndex + 1).padStart(2, "0");

      onChange?.(`${displayYear}-${month}`);
      setIsOpen(false);
    };

    const handleCurrentMonth = () => {
      const today = new Date();
      const year = today.getFullYear();

      const month = String(today.getMonth() + 1).padStart(2, "0");

      onChange?.(`${year}-${month}`);
      setDisplayYear(year);
      setIsOpen(false);
    };

    return (
      <div ref={wrapperRef} className={cn("relative w-full min-w-0", className)}>
        <div className="relative">
          {/* INPUT TRIGGER */}
          <button
            type="button"
            disabled={disabled}
            aria-expanded={isOpen}
            aria-haspopup="dialog"
            aria-label="Pilih bulan dan tahun"
            aria-invalid={hasError}
            onClick={handleOpen}
            className={cn(
              inputBaseClassName,
              appearanceClassName,
              "h-10 justify-between gap-3 rounded-lg px-3",
              getBorderClassName(isOpen, hasError),
              triggerClassName,
            )}
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <IconCalendar size={18} strokeWidth={1.7} className={iconClassName} />

              <span className={cn("truncate", getTextClassName(Boolean(displayValue), isPrimary))}>
                {displayValue || "Pilih bulan dan tahun"}
              </span>
            </span>

            <IconChevronDown
              size={17}
              strokeWidth={1.8}
              className={cn(
                iconClassName,
                "transition-transform duration-200",
                isOpen && "rotate-180",
              )}
            />
          </button>

          {/* MONTH YEAR POPUP */}
          {isOpen && !disabled && (
            <div
              role="dialog"
              aria-label="Pilih bulan dan tahun"
              className="
                absolute left-0 top-full z-50 mt-2
                w-[min(280px,calc(100vw-2rem))]
                rounded-xl border border-slate-200
                bg-white p-3 shadow-xl
                dark:border-slate-600
                dark:bg-slate-800
                dark:shadow-black/30
              "
            >
              {/* HEADER YEAR */}
              <div className="mb-3 flex items-center justify-between gap-2">
                <button
                  type="button"
                  aria-label="Tahun sebelumnya"
                  disabled={displayYear <= 2000}
                  onClick={() => setDisplayYear((year) => Math.max(2000, year - 1))}
                  className="
                    flex h-8 w-8 items-center
                    justify-center rounded-lg
                    text-slate-600
                    transition hover:bg-slate-100
                    disabled:opacity-30
                    dark:text-slate-300
                    dark:hover:bg-slate-700
                  "
                >
                  <IconChevronLeft size={18} />
                </button>

                <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                  {displayYear}
                </span>

                <button
                  type="button"
                  aria-label="Tahun berikutnya"
                  disabled={displayYear >= 2100}
                  onClick={() => setDisplayYear((year) => Math.min(2100, year + 1))}
                  className="
                    flex h-8 w-8 items-center
                    justify-center rounded-lg
                    text-slate-600
                    transition hover:bg-slate-100
                    disabled:opacity-30
                    dark:text-slate-300
                    dark:hover:bg-slate-700
                  "
                >
                  <IconChevronRight size={18} />
                </button>
              </div>

              {/* MONTH GRID */}
              <div className="grid grid-cols-3 gap-1">
                {MONTHS.map((month, index) => {
                  const isSelected = selectedMonth === index && selectedYear === displayYear;

                  return (
                    <button
                      key={month}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => handleMonthSelect(index)}
                      className={cn(
                        "flex h-10 items-center justify-center",
                        "rounded-md text-sm transition-colors",

                        isSelected
                          ? `
                            bg-blue-600
                            font-semibold text-white
                            hover:bg-blue-700
                            dark:bg-blue-600
                          `
                          : `
                            text-slate-700
                            hover:bg-blue-50
                            hover:text-blue-600
                            dark:text-slate-200
                            dark:hover:bg-slate-700
                            dark:hover:text-blue-300
                          `,
                      )}
                    >
                      {month}
                    </button>
                  );
                })}
              </div>

              {/* FOOTER */}
              <div className="mt-3 flex items-center justify-between border-t border-slate-200 pt-3 dark:border-slate-600">
                <button
                  type="button"
                  disabled={required}
                  onClick={() => {
                    onChange?.("");
                    setIsOpen(false);
                  }}
                  className="
                    rounded-md px-2 py-1.5
                    text-xs font-medium
                    text-slate-600
                    hover:bg-slate-100
                    disabled:opacity-40
                    dark:text-slate-300
                    dark:hover:bg-slate-700
                  "
                >
                  Hapus
                </button>

                <button
                  type="button"
                  onClick={handleCurrentMonth}
                  className="
                    rounded-md px-2 py-1.5
                    text-xs font-semibold
                    text-blue-600
                    hover:bg-blue-50
                    dark:text-blue-400
                    dark:hover:bg-blue-500/15
                  "
                >
                  Bulan ini
                </button>
              </div>
            </div>
          )}
        </div>

        <ErrorMessage error={error} />
      </div>
    );
  }

  // =====================================
  // DATE / DATETIME MODE
  // =====================================

  const inputType = variant === "datetime" ? "datetime-local" : "date";

  return (
    <div className={cn("relative w-50", className)}>
      <div className="relative">
        {/* CALENDAR ICON */}
        <div
          className="
            pointer-events-none absolute
            inset-y-0 left-0 z-10
            flex items-center pl-4
          "
        >
          <IconCalendar size={17} strokeWidth={1.8} className={iconClassName} />
        </div>

        {/* NATIVE DATE INPUT */}
        <input
          type={inputType}
          value={value}
          required={required}
          disabled={disabled}
          aria-invalid={hasError}
          onChange={(event) => onChange?.(event.target.value)}
          className={cn(
            inputBaseClassName,
            appearanceClassName,

            getTextClassName(Boolean(value), isPrimary),

            `
              h-10 cursor-pointer pl-11 pr-3

              scheme-light
              dark:scheme-dark

              [&::-webkit-calendar-picker-indicator]:absolute
              [&::-webkit-calendar-picker-indicator]:inset-0
              [&::-webkit-calendar-picker-indicator]:h-full
              [&::-webkit-calendar-picker-indicator]:w-full
              [&::-webkit-calendar-picker-indicator]:cursor-pointer
              [&::-webkit-calendar-picker-indicator]:opacity-0
            `,

            getBorderClassName(false, hasError),
            triggerClassName,
          )}
        />
      </div>

      <ErrorMessage error={error} />
    </div>
  );
}
