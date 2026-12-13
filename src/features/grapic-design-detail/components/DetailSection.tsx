import type { ReactNode } from "react";

interface DetailSectionProps {
  title: string;
  actions?: ReactNode;
  children: ReactNode;
}

export default function DetailSection({ title, actions, children }: DetailSectionProps) {
  return (
    <section
      className="
        min-w-0
        rounded-lg
        border border-slate-100
        border-l-[3px] border-l-primary-900
        bg-white
        px-4 py-4
        shadow-sm
        border-l-primary-600
        dark:border-slate-700
        dark:border-l-slate-300
        dark:bg-table-card
        sm:rounded-xl
        sm:border-l
        sm:border-l-slate-100
        sm:px-6 sm:py-5
        sm:dark:border-l-slate-700
      "
    >
      <div
        className="
          mb-4 flex flex-col
          items-start gap-2
          sm:mb-5 sm:flex-row
          sm:items-center sm:justify-between
          sm:gap-3
          sm:border-b sm:border-slate-100
          sm:pb-4
          sm:dark:border-slate-700
        "
      >
        <h2 className="wrap-break-word text-sm font-medium text-text-title">{title}</h2>

        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>

      {children}
    </section>
  );
}
