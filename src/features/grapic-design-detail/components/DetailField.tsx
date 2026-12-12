import type { ReactNode } from "react";

interface DetailFieldProps {
  label: string;
  children: ReactNode;
  fullWidth?: boolean;
}

export default function DetailField({ label, children, fullWidth = false }: DetailFieldProps) {
  return (
    <div
      className={`
        grid min-w-0 grid-cols-1 gap-1
        text-xs
        sm:grid-cols-[180px_minmax(0,1fr)]
        sm:gap-4 sm:text-sm
        ${fullWidth ? "col-span-2 sm:col-span-1" : ""}
      `}
    >
      <dt className="text-[11px] font-normal text-text-secondary/75 sm:text-sm sm:text-text-secondary">
        {label}
      </dt>

      <dd className="min-w-0 wrap-break-word font-medium leading-relaxed text-text-title sm:text-text-secondary">
        {children}
      </dd>
    </div>
  );
}
