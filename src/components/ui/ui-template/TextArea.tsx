import type { TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

import { IconAlertCircle } from "@tabler/icons-react";

export interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: string;
  label?: string;
}

export default function TextArea({
  className,
  error,
  id,
  label,
  required,
  rows = 4,
  ...props
}: TextAreaProps) {
  const inputId = id ?? props.name;

  return (
    <div className="flex flex-col gap-2">
      {/* LABEL */}
      {label && (
        <div className="flex items-center justify-between">
          <label className="text-sm font-semibold text-text-secondary" htmlFor={inputId}>
            {label}

            {required && <span className="ml-1 text-red-500 dark:text-red-400">*</span>}
          </label>
        </div>
      )}

      {/* TEXTAREA */}
      <textarea
        className={cn(
          "w-full resize-none rounded-lg border px-4 py-3",
          "text-sm transition-colors outline-none",

          // Light mode
          "bg-white text-slate-800",
          "border-slate-300 placeholder:text-slate-400",

          // Dark mode
          "dark:bg-slate-800 dark:text-slate-200",
          "dark:border-slate-700 dark:placeholder:text-slate-500",

          // Focus
          "focus:border-primary-500 focus:ring-1 focus:ring-primary-500/20",
          "dark:focus:border-blue-500 dark:focus:ring-blue-500/20",

          // Disabled
          "disabled:cursor-not-allowed disabled:opacity-60",

          // Error
          error &&
            "border-danger-500 focus:border-danger-500 focus:ring-danger-500/20 dark:border-red-400 dark:focus:border-red-400 dark:focus:ring-red-400/20",

          className,
        )}
        id={inputId}
        rows={rows}
        required={required}
        aria-invalid={error ? true : undefined}
        {...props}
      />

      {/* ERROR MESSAGE */}
      {error && (
        <small className="flex items-center gap-1 text-xs font-normal text-danger-500 dark:text-red-400">
          <IconAlertCircle size={14} strokeWidth={2} className="shrink-0" />
          <span>{error}</span>
        </small>
      )}
    </div>
  );
}
