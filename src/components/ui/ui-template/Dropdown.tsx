import { useEffect, useMemo, useRef, useState } from "react";

import {
  IconChevronDown,
  IconAlertCircle,
  IconSearch,
  IconX,
  IconCheck,
} from "@tabler/icons-react";

import { cn } from "@/lib/utils";

export interface DropdownOption {
  label: string;
  value: string;
}

export interface DropdownProps {
  value: string;
  options: (string | DropdownOption)[];
  onChange: (value: string) => void;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
  triggerClassName?: string;
  error?: string;
  appearance?: "default" | "primary";
  mobileSheet?: boolean;
  searchable?: boolean;
  searchPlaceholder?: string;
  sheetTitle?: string;
  displayValue?: string;
  onSearchChange?: (value: string) => void;
  emptyMessage?: string;
  emptyActionLabel?: string;
  onEmptyActionClick?: (search: string) => void;
}

export default function Dropdown({
  value,
  options,
  onChange,
  disabled = false,
  placeholder = "Pilih...",
  className,
  triggerClassName,
  error,
  appearance = "default",
  mobileSheet = false,
  searchable = false,
  searchPlaceholder = "Cari...",
  sheetTitle = "Pilih pilihan",
  displayValue,
  onSearchChange,
  emptyMessage,
  emptyActionLabel,
  onEmptyActionClick,
}: DropdownProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [draftValue, setDraftValue] = useState(value);

  const dropdownRef = useRef<HTMLDivElement>(null);

  const isPrimary = appearance === "primary";

  const handleClose = () => {
    setOpen(false);
    setSearch("");
  };

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event: PointerEvent) => {
      const target = event.target as Node;

      if (dropdownRef.current && !dropdownRef.current.contains(target)) {
        handleClose();
      }
    };

    document.addEventListener("pointerdown", handleClickOutside);

    return () => {
      document.removeEventListener("pointerdown", handleClickOutside);
    };
  }, [open]);

  const normalizedOptions = useMemo(
    () =>
      options.map((option) =>
        typeof option === "string" ? { label: option, value: option } : option,
      ),
    [options],
  );

  const filteredOptions = useMemo(() => {
    if (onSearchChange || !searchable) {
      return normalizedOptions;
    }

    return normalizedOptions.filter((option) =>
      option.label.toLowerCase().includes(search.trim().toLowerCase()),
    );
  }, [normalizedOptions, search, searchable, onSearchChange]);

  const selectedLabel = normalizedOptions.find((option) => option.value === value)?.label ?? "";

  const triggerLabel =
    displayValue !== undefined ? displayValue : selectedLabel || value || placeholder;

  const handleOpen = () => {
    setDraftValue(value);
    setSearch("");
    setOpen(true);
  };

  const handleApply = () => {
    onChange(draftValue);
    handleClose();
  };

  const handleSearchChange = (nextSearch: string) => {
    setSearch(nextSearch);
    onSearchChange?.(nextSearch);
  };

  const handleSelect = (optionValue: string) => {
    onChange(optionValue);
    handleClose();
  };

  return (
    <div ref={dropdownRef} className={cn("relative w-40", className)}>
      <div className="relative w-full">
        {/* TRIGGER */}
        <button
          type="button"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-invalid={Boolean(error)}
          disabled={disabled}
          onClick={() => (open ? handleClose() : handleOpen())}
          className={cn(
            // Base
            "flex h-10 w-full items-center justify-between",
            "gap-2 rounded-md border px-3 text-sm",
            "transition-colors duration-150 outline-none",

            // Appearance
            isPrimary ? "bg-primary-50 dark:bg-primary-600" : "bg-white dark:bg-slate-800",

            // Border
            "border-slate-200 dark:border-slate-600",
            "hover:border-slate-400 dark:hover:border-slate-400",

            // Focus
            "focus-visible:border-slate-400",
            "dark:focus-visible:border-slate-400",
            "focus-visible:ring-2 focus-visible:ring-slate-400/10",

            // Disabled
            "disabled:cursor-not-allowed disabled:opacity-60",

            // Open
            open && !error && "border-slate-400 dark:border-slate-400",

            // Error
            error &&
              "border-danger-500 hover:border-danger-500 dark:border-red-400 dark:hover:border-red-400",

            triggerClassName,
          )}
        >
          <span
            className={cn(
              "min-w-0 truncate",

              error
                ? "text-danger-500 dark:text-red-300"
                : !value && !displayValue
                  ? cn("text-slate-500", isPrimary ? "dark:text-white/80" : "dark:text-slate-400")
                  : cn("text-slate-500", isPrimary ? "dark:text-slate-200" : "dark:text-slate-100"),
            )}
          >
            {triggerLabel}
          </span>

          {!disabled && (
            <IconChevronDown
              size={20}
              strokeWidth={1.5}
              className={cn(
                "shrink-0 text-slate-500 transition-transform",
                isPrimary ? "dark:text-white/80" : "dark:text-slate-400",
                open && "rotate-180",
              )}
            />
          )}
        </button>

        {/* DESKTOP DROPDOWN */}
        {open && (
          <div
            className={cn(
              "absolute left-0 top-full z-50 mt-2",
              "w-full overflow-hidden rounded-lg border",
              "border-slate-200 bg-white shadow-lg",
              "dark:border-slate-600 dark:bg-slate-800",
              "dark:shadow-black/30",

              mobileSheet && "hidden md:block",
            )}
          >
            {searchable && (
              <div className="border-b border-slate-200 p-2 dark:border-slate-700">
                <div
                  className="
                    flex h-9 items-center gap-2
                    rounded-md border border-slate-200
                    bg-slate-50 px-2
                    focus-within:border-slate-400

                    dark:border-slate-600
                    dark:bg-slate-900
                    dark:focus-within:border-slate-400
                  "
                >
                  <IconSearch size={16} strokeWidth={1.7} className="shrink-0 text-slate-400" />

                  <input
                    type="search"
                    value={search}
                    onChange={(event) => handleSearchChange(event.target.value)}
                    placeholder={searchPlaceholder}
                    aria-label={searchPlaceholder}
                    className="
                      h-full min-w-0 flex-1
                      bg-transparent text-sm
                      text-text-title outline-none
                      placeholder:text-slate-500
                      dark:text-slate-100
                      dark:placeholder:text-slate-400
                    "
                  />
                </div>
              </div>
            )}

            <div role="listbox" className="max-h-60 space-y-1 overflow-y-auto p-1.5">
              {filteredOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  role="option"
                  aria-selected={value === option.value}
                  className={cn(
                    "flex min-h-10 w-full items-center",
                    "justify-between gap-2 rounded-md",
                    "border px-3 py-2 text-left text-sm",
                    "transition-colors outline-none",
                    "focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-slate-400",

                    value === option.value
                      ? `
                        border-blue-200 bg-blue-50
                        font-semibold text-blue-700
                        dark:border-blue-400/50
                        dark:bg-blue-500/15
                        dark:text-blue-300
                      `
                      : `
                        border-transparent
                        text-text-secondary
                        hover:bg-slate-100
                        dark:text-slate-200
                        dark:hover:bg-slate-700
                      `,
                  )}
                  onClick={() => handleSelect(option.value)}
                >
                  <span className="min-w-0 wrap-break-word">{option.label}</span>

                  {value === option.value && <IconCheck size={17} className="shrink-0" />}
                </button>
              ))}

              {filteredOptions.length === 0 && (
                <div className="px-3 py-4 text-center text-sm text-slate-500 dark:text-slate-400">
                  {onEmptyActionClick && search.trim() ? (
                    <p>
                      {emptyMessage ?? "Pilihan tidak ditemukan."}{" "}
                      <button
                        type="button"
                        className="
                          font-semibold text-blue-700
                          underline hover:text-blue-900
                          dark:text-blue-300
                          dark:hover:text-blue-200
                        "
                        onClick={() => {
                          const searchValue = search.trim();

                          handleClose();

                          onEmptyActionClick(searchValue);
                        }}
                      >
                        {emptyActionLabel ?? "Tambah data baru"}
                      </button>
                    </p>
                  ) : (
                    <p>Pilihan tidak ditemukan.</p>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* MOBILE BOTTOM SHEET */}
      {open && mobileSheet && (
        <div className="fixed inset-0 z-100 md:hidden">
          {/* BACKDROP */}
          <button
            type="button"
            aria-label="Tutup pilihan"
            onClick={handleClose}
            className="absolute inset-0 h-full w-full bg-black/40 dark:bg-black/60"
          />

          {/* SHEET */}
          <div
            role="dialog"
            aria-modal="true"
            aria-label={sheetTitle}
            className="
              absolute inset-x-0 bottom-0
              flex h-[60dvh] max-h-[90dvh]
              flex-col overflow-hidden
              rounded-t-3xl border border-slate-200
              bg-white shadow-xl
              dark:border-slate-700
              dark:bg-slate-800
            "
          >
            {/* HANDLE */}
            <div className="flex shrink-0 justify-center pt-2.5">
              <div className="h-1.5 w-11 rounded-full bg-slate-300 dark:bg-slate-500" />
            </div>

            {/* HEADER */}
            <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-5 py-3 dark:border-slate-700">
              <h2 className="text-base font-semibold text-primary-600 dark:text-blue-300">
                {sheetTitle}
              </h2>

              <button
                type="button"
                onClick={handleClose}
                aria-label="Tutup"
                className="
                  flex h-8 w-8 items-center justify-center
                  rounded-full bg-slate-100
                  text-slate-500 transition
                  hover:bg-slate-200
                  dark:bg-slate-700
                  dark:text-slate-200
                  dark:hover:bg-slate-600
                "
              >
                <IconX size={18} strokeWidth={2} />
              </button>
            </div>

            {/* SEARCH */}
            <div className="shrink-0 border-b border-slate-200 px-4 py-3 dark:border-slate-700">
              <div
                className="
                  flex h-10 items-center gap-2
                  rounded-lg border border-slate-200
                  bg-white px-3
                  focus-within:border-slate-400
                  dark:border-slate-600
                  dark:bg-slate-900
                  dark:focus-within:border-slate-400
                "
              >
                <IconSearch size={18} strokeWidth={1.7} className="shrink-0 text-slate-400" />

                <input
                  type="search"
                  value={search}
                  onChange={(event) => handleSearchChange(event.target.value)}
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder}
                  className="
                    h-full min-w-0 flex-1
                    bg-transparent text-sm
                    text-text-title outline-none
                    placeholder:text-slate-500
                    dark:text-slate-100
                    dark:placeholder:text-slate-400
                  "
                />
              </div>
            </div>

            {/* OPTIONS */}
            <div
              role="listbox"
              aria-label={sheetTitle}
              className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-2"
            >
              <div className="flex flex-col gap-1">
                {filteredOptions.map((option) => {
                  const selected = draftValue === option.value;

                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => setDraftValue(option.value)}
                      className={cn(
                        "flex min-h-11 w-full items-center",
                        "justify-between gap-3 rounded-xl",
                        "border px-3 py-2 text-left transition",

                        selected
                          ? `
                            border-blue-500 bg-blue-50
                            dark:border-blue-400
                            dark:bg-blue-500/15
                          `
                          : `
                            border-slate-200 bg-white
                            hover:bg-slate-50
                            dark:border-slate-700
                            dark:bg-slate-800
                            dark:hover:bg-slate-700
                          `,
                      )}
                    >
                      <span
                        className={cn(
                          "flex min-w-0 items-center gap-2 text-sm",

                          selected
                            ? "font-semibold text-blue-700 dark:text-blue-300"
                            : "text-text-title dark:text-slate-200",
                        )}
                      >
                        <span
                          className={cn(
                            "h-2 w-2 shrink-0 rounded-full",

                            selected
                              ? "bg-primary-600 dark:bg-blue-400"
                              : "bg-slate-300 dark:bg-slate-500",
                          )}
                        />

                        <span className="min-w-0 wrap-break-word">{option.label}</span>
                      </span>

                      <span
                        className={cn(
                          "flex h-4 w-4 shrink-0",
                          "items-center justify-center",
                          "rounded-full border",

                          selected
                            ? "border-primary-600 dark:border-blue-400"
                            : "border-slate-400 dark:border-slate-500",
                        )}
                      >
                        {selected && (
                          <span className="h-2 w-2 rounded-full bg-primary-600 dark:bg-blue-400" />
                        )}
                      </span>
                    </button>
                  );
                })}

                {filteredOptions.length === 0 && (
                  <div className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                    {onEmptyActionClick && search.trim() ? (
                      <>
                        <p>{emptyMessage ?? "Pilihan tidak ditemukan."}</p>

                        <button
                          type="button"
                          className="mt-1 font-semibold text-blue-700 underline dark:text-blue-300"
                          onClick={() => {
                            const searchValue = search.trim();

                            handleClose();

                            onEmptyActionClick(searchValue);
                          }}
                        >
                          {emptyActionLabel ?? "Tambah data baru"}
                        </button>
                      </>
                    ) : (
                      <p>Pilihan tidak ditemukan.</p>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* FOOTER */}
            <div className="shrink-0 border-t border-slate-200 px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] dark:border-slate-700">
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleApply}
                  disabled={!draftValue}
                  className="
                    w-full rounded-xl bg-primary-600
                    px-6 py-3 text-sm font-semibold
                    text-white shadow-md transition
                    hover:bg-blue-900
                    dark:bg-blue-600
                    dark:hover:bg-blue-700
                    disabled:cursor-not-allowed
                    disabled:opacity-50
                  "
                >
                  Terapkan
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ERROR */}
      {error && (
        <small className="mt-1 flex items-center gap-1 text-xs font-normal text-danger-500 dark:text-red-400">
          <IconAlertCircle size={14} strokeWidth={2} />
          <span>{error}</span>
        </small>
      )}
    </div>
  );
}
