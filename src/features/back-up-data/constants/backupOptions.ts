import type {
  BackupFrequency,
  BackupStatus,
  BackupType,
  RestoreStatus,
  RestoreRollbackStatus,
  RestoreStep,
} from "../types/backup.types";

// ==========================================
// BACKUP TYPE LABELS
// ==========================================

export const backupTypeLabels: Record<BackupType, string> = {
  manual: "Backup Manual",
  automatic: "Backup Otomatis",
  safety: "Backup Pengaman",
};

export const backupTypeOptions: {
  value: BackupType | "all";
  label: string;
}[] = [
  { value: "all", label: "Semua jenis" },
  { value: "automatic", label: backupTypeLabels.automatic },
  { value: "manual", label: backupTypeLabels.manual },
  { value: "safety", label: backupTypeLabels.safety },
];

// ==========================================
// BACKUP STATUS
// ==========================================

export const backupStatusLabels: Record<BackupStatus, string> = {
  pending: "Menunggu",
  processing: "Diproses",
  success: "Berhasil",
  failed: "Gagal",
};

export const backupStatusOptions: {
  value: BackupStatus | "all";
  label: string;
}[] = [
  { value: "all", label: "Semua status" },
  { value: "pending", label: backupStatusLabels.pending },
  { value: "processing", label: backupStatusLabels.processing },
  { value: "success", label: backupStatusLabels.success },
  { value: "failed", label: backupStatusLabels.failed },
];

// ==========================================
// RESTORE STATUS
// ==========================================

export const restoreStatusLabels: Record<RestoreStatus, string> = {
  pending: "Menunggu Antrean",
  processing: "Sedang Diproses",
  success: "Berhasil",
  failed: "Gagal",
};

export const restoreStatusOptions: {
  value: RestoreStatus | "all";
  label: string;
}[] = [
  { value: "all", label: "Semua status" },
  { value: "pending", label: restoreStatusLabels.pending },
  { value: "processing", label: restoreStatusLabels.processing },
  { value: "success", label: restoreStatusLabels.success },
  { value: "failed", label: restoreStatusLabels.failed },
];

// ==========================================
// ROLLBACK STATUS
// ==========================================

export const rollbackStatusLabels: Record<RestoreRollbackStatus, string> = {
  processing: "Sedang Mengembalikan Data",
  success: "Data Berhasil Dikembalikan",
  failed: "Pengembalian Data Gagal",
};

// ==========================================
// RESTORE STEP LABELS
// ==========================================

export const restoreStepLabels: Record<RestoreStep, string> = {
  validating_archive: "Memvalidasi File Backup",
  preparing_restore: "Menyiapkan Pemulihan",
  creating_safety_backup: "Membuat Backup Pengaman",
  restoring_database: "Memulihkan Database",
  restoring_minio: "Memulihkan Penyimpanan MinIO",
  restoring_local_storage: "Memulihkan Penyimpanan Lokal",
  verifying_restore: "Memverifikasi Hasil Pemulihan",
  rolling_back: "Mengembalikan Kondisi Sebelumnya",
  finalizing: "Menyelesaikan Pemulihan",
};

// ==========================================
// NORMAL RESTORE STEPS
// Rollback tidak termasuk alur normal.
// ==========================================

export const restoreSteps: RestoreStep[] = [
  "validating_archive",
  "preparing_restore",
  "creating_safety_backup",
  "restoring_database",
  "restoring_minio",
  "restoring_local_storage",
  "verifying_restore",
  "finalizing",
];

// ==========================================
// BACKUP FREQUENCY
// ==========================================

export const backupFrequencyOptions: {
  value: BackupFrequency;
  label: string;
}[] = [
  { value: "daily", label: "Setiap Hari" },
  { value: "weekly", label: "Setiap Minggu" },
  { value: "monthly", label: "Setiap Bulan" },
];
