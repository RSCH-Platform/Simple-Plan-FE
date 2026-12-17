import type { InputHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { IconAlertCircle } from "@tabler/icons-react";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  error?: string;
  icon?: ReactNode;
  label?: string;
  appearance?: "default" | "primary";
}

export default function Input({
  className,
  error,
  icon,
  id,
  label,
  required,
  type = "text",
  appearance = "default",
  ...props
}: InputProps) {
  const inputId = id ?? props.name;
  const isPrimary = appearance === "primary";

  return (
    <div className="flex flex-col gap-2">
      {label && (
        <div className="flex items-center justify-between">
          <label className="text-sm font-semibold text-text-secondary" htmlFor={inputId}>
            {label}

            {required && <span className="ml-1 text-red-500">*</span>}
          </label>
        </div>
      )}

      <div className="relative">
        {icon && (
          <span
            className={cn(
              "pointer-events-none absolute left-4 top-1/2 -translate-y-1/2",
              "text-slate-500",
              isPrimary ? "dark:text-white/80" : "dark:text-slate-400",
            )}
          >
            {icon}
          </span>
        )}

        <input
          className={cn(
            // Base
            "h-11 w-full rounded-md border px-4 text-sm",
            "outline-none transition-colors duration-150",

            // Appearance
            isPrimary ? "bg-primary-50 dark:bg-primary-600" : "bg-white dark:bg-slate-800",

            // Text
            "text-text-title",
            isPrimary ? "dark:text-white" : "dark:text-slate-100",

            // Placeholder
            "placeholder:text-slate-500",
            isPrimary ? "dark:placeholder:text-white/80" : "dark:placeholder:text-slate-400",

            // Border
            "border-slate-200 dark:border-slate-600",
            "hover:border-slate-400 dark:hover:border-slate-400",

            // Focus
            "focus:border-slate-400 dark:focus:border-slate-400",
            "focus:ring-2 focus:ring-slate-400/10",
            "dark:focus:ring-slate-400/15",

            // Disabled
            "disabled:cursor-not-allowed disabled:opacity-50",

            // Browser color scheme
            "scheme-light dark:scheme-dark",

            // Autofill background
            isPrimary
              ? `
                [&:-webkit-autofill]:[box-shadow:0_0_0_1000px_var(--color-primary-50)_inset]
                dark:[&:-webkit-autofill]:[box-shadow:0_0_0_1000px_var(--color-primary-600)_inset]
              `
              : `
                [&:-webkit-autofill]:[box-shadow:0_0_0_1000px_white_inset]
                dark:[&:-webkit-autofill]:[box-shadow:0_0_0_1000px_var(--color-slate-800)_inset]
              `,

            // Autofill text
            "[&:-webkit-autofill]:[-webkit-text-fill-color:#334155]",
            isPrimary
              ? "dark:[&:-webkit-autofill]:[-webkit-text-fill-color:#ffffff]"
              : "dark:[&:-webkit-autofill]:[-webkit-text-fill-color:#f1f5f9]",

            // Autofill cursor
            "[&:-webkit-autofill]:caret-slate-700",
            "dark:[&:-webkit-autofill]:caret-white",

            // Icon
            icon && "pl-11",

            // Error
            error &&
              `
                border-danger-500
                hover:border-danger-500
                focus:border-danger-500
                focus:ring-danger-500/10

                dark:border-red-400
                dark:hover:border-red-400
                dark:focus:border-red-400
              `,

            className,
          )}
          id={inputId}
          required={required}
          type={type}
          aria-invalid={Boolean(error)}
          {...props}
        />
      </div>

      {error && (
        <small className="flex items-center gap-1 text-xs font-normal text-danger-500 dark:text-red-400">
          <IconAlertCircle size={14} strokeWidth={2} />
          <span>{error}</span>
        </small>
      )}
    </div>
  );
}
