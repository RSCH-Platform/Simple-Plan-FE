import type { BackupStatus, BackupType, RestoreRollbackStatus } from "../types/backup.types";

import {
  backupTypeLabels,
  backupStatusLabels,
  restoreStatusLabels,
  rollbackStatusLabels,
} from "../constants/backupOptions";

// ==========================================
// PROPS
// ==========================================

interface BackupStatusBadgeProps {
  status?: BackupStatus | null;
  type?: BackupType;
  showDot?: boolean;
  mode?: "backup" | "restore" | "rollback";
}

// ==========================================
// STATUS CONFIGURATION
// ==========================================

const statusConfig = {
  pending: {
    className: `
      border-blue-200 bg-blue-50
      text-blue-600
      dark:border-blue-800
      dark:bg-blue-950
      dark:text-blue-400
    `,

    dot: "bg-blue-500",
  },

  processing: {
    className: `
      border-amber-200 bg-amber-50
      text-amber-700
      dark:border-amber-800
      dark:bg-amber-950
      dark:text-amber-400
    `,

    dot: "bg-amber-500",
  },

  success: {
    className: `
      bg-badge-done-fill
      text-badge-done-text
      border-badge-done-stroke
    `,

    dot: "bg-emerald-500",
  },

  failed: {
    className: `
      bg-badge-denied-fill
      text-badge-denied-text
      border-badge-denied-stroke
    `,

    dot: "bg-red-500",
  },
};

// ==========================================
// MAIN COMPONENT
// ==========================================

export default function BackupStatusBadge({
  status,
  type,
  showDot = false,
  mode = "backup",
}: BackupStatusBadgeProps) {
  // ========================================
  // BACKUP TYPE
  // ========================================

  if (type) {
    return (
      <span
        className="
          inline-flex w-fit
          rounded-full
          bg-slate-100 px-2.5 py-1
          text-xs font-medium text-slate-600
          dark:bg-slate-800
          dark:text-slate-300
        "
      >
        {backupTypeLabels[type]}
      </span>
    );
  }

  // ========================================
  // INACTIVE STATUS
  // ========================================

  if (!status) {
    return null;
  }

  if (mode === "rollback" && status === "pending") {
    return null;
  }

  const config = statusConfig[status];

  // ========================================
  // STATUS LABEL
  // ========================================

  const label =
    mode === "rollback"
      ? rollbackStatusLabels[status as RestoreRollbackStatus]
      : mode === "restore"
        ? restoreStatusLabels[status]
        : backupStatusLabels[status];

  // ========================================
  // RENDER BADGE
  // ========================================

  return (
    <span
      className={`
        inline-flex w-fit items-center
        gap-1.5 rounded-full border
        px-2.5 py-0.5
        text-xs font-semibold
        ${mode === "rollback" ? "whitespace-normal" : "whitespace-nowrap"}
        ${config.className}
      `}
    >
      {showDot && (
        <span
          className={`
            size-1.5 shrink-0
            rounded-full
            ${config.dot}
            ${status === "processing" ? "motion-safe:animate-pulse" : ""}
          `}
        />
      )}

      {label}
    </span>
  );
}
