import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { IconX } from "@tabler/icons-react";
import Dropdown from "@/components/ui/ui-template/Dropdown";
import DateInput from "@/components/ui/ui-template/DateInput";
import Button from "@/components/ui/ui-template/Button";
import CategorySelector from "@/components/ui/ui-template/CategorySelector";
import type { RestoreStatus } from "../types/backup.types";
import type { RestoreFilters, SourceOption } from "./RestoreFilter";

interface Props {
  show: boolean;
  filters: RestoreFilters;
  sourceOptions: SourceOption[];
  onClose: () => void;
  onApply: (filters: RestoreFilters) => void;
}
const statusOptions: { label: string; value: RestoreStatus }[] = [
  { label: "Menunggu", value: "pending" },
  { label: "Diproses", value: "processing" },
  { label: "Gagal", value: "failed" },
  { label: "Berhasil", value: "success" },
];
function FilterContent({ filters, sourceOptions, onClose, onApply }: Omit<Props, "show">) {
  const [draft, setDraft] = useState<RestoreFilters>(() => ({ ...filters }));
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleEscape);
    const media = window.matchMedia("(min-width: 768px)");
    const handleResize = () => {
      if (media.matches) onClose();
    };
    media.addEventListener("change", handleResize);
    return () => {
      document.removeEventListener("keydown", handleEscape);
      media.removeEventListener("change", handleResize);
    };
  }, [onClose]);
  const apply = (next: RestoreFilters) => {
    onApply(next);
    onClose();
  };
  return createPortal(
    <div className="fixed inset-0 z-100 md:hidden">
      <button
        type="button"
        aria-label="Tutup filter"
        onClick={onClose}
        className="absolute inset-0 h-full w-full bg-black/40"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="restore-filter-title"
        className="absolute inset-x-0 bottom-0 flex max-h-[90dvh] flex-col overflow-hidden rounded-t-3xl border border-med-border bg-table-card shadow-xl"
      >
        <div className="flex shrink-0 justify-center pt-2.5">
          <div className="h-1.5 w-11 rounded-full bg-slate-300 dark:bg-slate-600" />
        </div>
        <div className="flex shrink-0 items-center justify-between px-5 py-4">
          <h2 id="restore-filter-title" className="text-base font-semibold text-text-title">
            Filter
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup filter"
            className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 transition hover:bg-button/40"
          >
            <IconX size={19} strokeWidth={2} />
          </button>
        </div>
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-5 pb-5">
          <section className="space-y-2">
            <h3 className="text-xs font-medium text-text-title">Back Up Sumber</h3>
            <Dropdown
              value={draft.backupHistoryId}
              options={sourceOptions}
              onChange={(backupHistoryId) =>
                setDraft((previous) => ({ ...previous, backupHistoryId }))
              }
              placeholder="Back Up Sumber"
              className="w-full"
            />
          </section>
          <section className="space-y-2">
            <h3 className="text-xs font-medium text-text-title">Tanggal</h3>
            <div className="relative z-10 w-full">
              <DateInput
                variant="range"
                startValue={draft.startDate}
                endValue={draft.endDate}
                onRangeChange={({ start, end }) =>
                  setDraft((previous) => ({ ...previous, startDate: start, endDate: end }))
                }
              />
            </div>
          </section>
          <section className="space-y-2">
            <h3 className="text-xs font-medium text-text-title">Status Pemulihan</h3>
            <CategorySelector<RestoreStatus>
              name="restore-status-mobile"
              value={draft.status === "all" ? ("" as RestoreStatus) : draft.status}
              options={statusOptions}
              onChange={(value) =>
                setDraft((previous) => ({
                  ...previous,
                  status: previous.status === value ? "all" : value,
                }))
              }
              className="[&>div]:flex! [&>div]:flex-wrap [&>div]:gap-2 [&_label]:w-auto [&_label]:min-w-24 [&_label]:min-h-9 [&_label]:items-center [&_label]:justify-center [&_label]:rounded-lg [&_label]:px-4 [&_label]:py-2 [&_input]:sr-only [&_label_span]:text-xs [&_label_span]:font-medium"
            />
          </section>
        </div>
        <div className="shrink-0 bg-table-card px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <div className="grid grid-cols-2 gap-3">
            <Button
              type="button"
              variant="secondary"
              label="Reset"
              onClick={() =>
                apply({
                  ...draft,
                  backupHistoryId: "all",
                  status: "all",
                  startDate: "",
                  endDate: "",
                })
              }
              className="w-full"
            />
            <Button
              type="button"
              label="Terapkan"
              onClick={() => apply(draft)}
              className="w-full"
            />
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
export default function RestoreFilterMobile({ show, ...props }: Props) {
  return show ? <FilterContent {...props} /> : null;
}
