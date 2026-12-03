import { useState } from "react";

import Modal from "@/components/ui/ui-template/Modal";
import Button from "@/components/ui/ui-template/Button";

import type { Backup } from "../types/backup.types";

interface BackupRestoreModalProps {
  show: boolean;
  backup: Backup | null;
  onClose: () => void;
  onConfirm: (confirmation: string) => void | Promise<void>;
  isLoading?: boolean;
}

// ==========================================
// CONSTANTS
// ==========================================

const CONFIRMATION_TEXT = "PULIHKAN";

// ==========================================
// FORMAT TANGGAL
// ==========================================

const formatBackupDate = (dateString: string): string => {
  const date = new Date(dateString);

  if (Number.isNaN(date.getTime())) return "-";

  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })
    .format(date)
    .replace(/,/g, "")
    .replace(/\./g, ":")
    .replace(/\s+pukul\s+/g, " ");
};

// ==========================================
// RESTORE MODAL CONTENT
// ==========================================

function RestoreModalContent({
  show,
  backup,
  onClose,
  onConfirm,
  isLoading = false,
}: BackupRestoreModalProps) {
  const [confirmation, setConfirmation] = useState("");

  // ==========================================
  // VALIDATION
  // ==========================================

  const isValid = confirmation === CONFIRMATION_TEXT;

  const isDisabled =
    !isValid ||
    isLoading ||
    !backup ||
    backup.status !== "success" ||
    backup.fileAvailable === false;

  // ==========================================
  // CONFIRM HANDLER
  // ==========================================

  const handleConfirm = () => {
    if (isDisabled) return;

    // Pengguna mengetik PULIHKAN,
    // tetapi API tetap menerima RESTORE.
    void onConfirm(CONFIRMATION_TEXT);
  };

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <Modal show={show} onClose={onClose} closeable={!isLoading} showHeader={false} maxWidth="md">
      <div className="rounded-xl bg-white px-5 py-5 dark:bg-slate-900">
        {/* TITLE */}

        <h2 className="font-semibold text-slate-900 dark:text-slate-100">Pulihkan Data?</h2>

        {/* DESCRIPTION */}

        <div className="mt-2 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
          <p className="wrap-break-word">
            Seluruh data saat ini akan diganti dengan data pada waktu back up{" "}
            {backup ? formatBackupDate(backup.backupDate) : "-"} ({backup?.fileName ?? "-"}).
          </p>

          <p>Tindakan ini tidak dapat dibatalkan.</p>
        </div>

        {/* CONFIRMATION INPUT */}

        <div className="mt-4 space-y-2">
          <label htmlFor="restore-confirmation" className="text-sm text-text-secondary">
            Ketik <strong>{CONFIRMATION_TEXT}</strong> untuk melanjutkan.
          </label>

          <input
            id="restore-confirmation"
            type="text"
            autoComplete="off"
            spellCheck={false}
            value={confirmation}
            disabled={isLoading}
            onChange={(event) => setConfirmation(event.target.value)}
            placeholder={CONFIRMATION_TEXT}
            className="
              h-10 w-full rounded-lg
              border border-med-border
              bg-table-card px-3
              text-sm text-text-secondary
              outline-none transition-colors
              focus:border-primary-600
              disabled:cursor-not-allowed
              disabled:opacity-50
            "
          />
        </div>

        {/* ACTION BUTTONS */}

        <div className="mt-6 grid grid-cols-2 gap-2">
          <Button
            type="button"
            label="Batal"
            variant="secondary"
            onClick={onClose}
            disabled={isLoading}
            className="
              w-full
              border-primary-600
              text-primary-600
              hover:bg-blue-50
              dark:border-blue-400
              dark:text-blue-400
              dark:hover:bg-slate-800
            "
          />

          <Button
            type="button"
            label={isLoading ? "Memproses..." : "Pulihkan"}
            variant="primary"
            onClick={handleConfirm}
            disabled={isDisabled}
            className="w-full"
          />
        </div>
      </div>
    </Modal>
  );
}

// ==========================================
// WRAPPER
// ==========================================

export default function BackupRestoreModal(props: BackupRestoreModalProps) {
  if (!props.show || !props.backup) return null;

  return <RestoreModalContent key={props.backup.id} {...props} />;
}
