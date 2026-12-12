import { IconAlertCircle, IconUsersGroup, IconPlus, IconCheck } from "@tabler/icons-react";

import Button from "@/components/ui/ui-template/Button";

import type { DesignOfficer, DesignPriority } from "../types/graphicDesignDetail.types";

interface AssignmentCardProps {
  priority: DesignPriority | "";
  officer: DesignOfficer | null;
  priorityError: string;
  officerError: string;
  isSaving: boolean;
  onPriorityChange: (value: DesignPriority | "") => void;
  onOpenOfficerModal: () => void;
  onSave: () => void;
}

const priorityOptions: DesignPriority[] = ["Tinggi", "Sedang", "Rendah"];

const sectionClassName = `
  rounded-lg
  border border-slate-100
  border-l-[3px] border-l-primary-900
  bg-white
  px-4 py-4
  shadow-sm
  dark:border-slate-700
  dark:border-l-primary-600
  dark:bg-table-card
  sm:rounded-xl
  sm:border-l sm:border-l-slate-100
  sm:px-5 sm:py-5
  sm:dark:border-l-slate-700
`;

export default function AssignmentCard({
  priority,
  officer,
  priorityError,
  officerError,
  isSaving,
  onPriorityChange,
  onOpenOfficerModal,
  onSave,
}: AssignmentCardProps) {
  return (
    <div className="space-y-3 sm:space-y-5">
      {/* PRIORITAS */}
      <section className={sectionClassName}>
        <h2 className="mb-2 text-xs font-normal text-text-secondary sm:mb-3 sm:text-sm sm:font-medium sm:text-text-title">
          Prioritas <span className="text-red-500">*</span>
        </h2>

        <div className="space-y-2">
          {priorityOptions.map((option) => {
            const isSelected = priority === option;

            return (
              <label
                key={option}
                className={`
                  flex min-h-9 cursor-pointer
                  items-center gap-2
                  rounded-lg border
                  px-3 py-2
                  transition-colors
                  sm:min-h-11 sm:gap-3 sm:py-2.5
                  ${
                    priorityError
                      ? "border-red-400"
                      : isSelected
                        ? "border-primary-600 bg-slate-50/70 dark:bg-blue-950/30"
                        : "border-slate-200 bg-white dark:border-slate-700 dark:bg-table-card"
                  }
                `}
              >
                <input
                  type="radio"
                  name="design-priority"
                  value={option}
                  checked={isSelected}
                  disabled={isSaving}
                  onChange={() => onPriorityChange(option)}
                  className="
                    h-3.5 w-3.5
                    shrink-0
                    cursor-pointer
                    accent-primary-600
                    sm:h-4 sm:w-4
                  "
                />

                <span className="text-xs text-text-title sm:text-sm">{option}</span>
              </label>
            );
          })}
        </div>

        {priorityError && (
          <small className="mt-2 flex items-center gap-1 text-xs text-danger-500">
            <IconAlertCircle size={14} strokeWidth={2} />
            <span>{priorityError}</span>
          </small>
        )}
      </section>

      {/* PETUGAS */}
      <section className={sectionClassName}>
        <h2 className="mb-2 flex items-center gap-2 text-xs font-normal text-text-secondary sm:mb-3 sm:text-sm sm:font-medium sm:text-text-title">
          <IconUsersGroup size={18} strokeWidth={1.7} className="hidden sm:block" />

          <span>
            Petugas <span className="text-red-500">*</span>
          </span>
        </h2>

        {officer && (
          <div
            className="
              mb-3 flex items-center gap-2
              rounded-lg
              border border-primary-600
              bg-blue-50
              px-3 py-2
              dark:bg-blue-950/30
              sm:gap-3 sm:py-2.5
            "
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-600 text-xs font-semibold text-white sm:h-9 sm:w-9">
              {officer.initials}
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium text-text-title sm:text-sm">
                {officer.name}
              </p>

              <p className="truncate text-[10px] text-text-secondary sm:text-xs">{officer.role}</p>
            </div>

            <IconCheck size={19} strokeWidth={2} className="shrink-0 text-primary-600" />
          </div>
        )}

        <Button
          type="button"
          variant="primary"
          className="w-full max-sm:min-h-9 max-sm:text-xs"
          disabled={isSaving}
          onClick={onOpenOfficerModal}
          icon={<IconPlus size={14} strokeWidth={2} />}
          label={officer ? "Ganti Petugas" : "Assign Petugas"}
        />

        {officerError && (
          <small className="mt-2 flex items-center gap-1 text-xs text-danger-500">
            <IconAlertCircle size={14} strokeWidth={2} />
            <span>{officerError}</span>
          </small>
        )}
      </section>

      {/* SIMPAN PENUGASAN */}
      <div className="flex justify-end">
        <Button
          type="button"
          variant="primary"
          label={isSaving ? "Menyimpan..." : "Simpan dan Tugaskan"}
          disabled={isSaving}
          onClick={onSave}
          className="w-full max-sm:min-h-9 max-sm:text-xs"
        />
      </div>
    </div>
  );
}
