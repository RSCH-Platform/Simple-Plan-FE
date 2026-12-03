export type BackupType = "automatic" | "manual" | "safety";

export type BackupStatus = "pending" | "processing" | "success" | "failed";

export type BackupFrequency = "daily" | "weekly" | "monthly";

// ==========================================
// RESTORE ENUMS
// ==========================================

export type RestoreStatus = "pending" | "processing" | "success" | "failed";

export type RestoreRollbackStatus = "processing" | "success" | "failed";

export type RestoreStep =
  | "validating_archive"
  | "preparing_restore"
  | "creating_safety_backup"
  | "restoring_database"
  | "restoring_minio"
  | "restoring_local_storage"
  | "verifying_restore"
  | "rolling_back"
  | "finalizing";

// ==========================================
// BACKUP
// ==========================================

export interface Backup {
  id: string;
  fileName: string;
  backupDate: string;
  type: BackupType;
  performedBy: string;
  fileAvailable?: boolean;
  fileSize: number;
  status: BackupStatus;
}

// ==========================================
// BACKUP FILTERS
// ==========================================

export interface BackupFilters {
  search: string;
  type: BackupType | "all";
  status: BackupStatus | "all";
  startDate: string;
  endDate: string;
}

// ==========================================
// BACKUP SCHEDULE
// ==========================================

export interface BackupSchedule {
  enabled: boolean;
  frequency: BackupFrequency;
  time: string;
  dayOfWeek: number;
  dayOfMonth: number;
}

// ==========================================
// RESTORE BACKUP SOURCE
// ==========================================

export interface RestoreBackupSource {
  id?: number | string;
  file_name?: string | null;
  filename?: string | null;
  type?: BackupType;
}

// ==========================================
// RESTORE RECORD
// ==========================================

export interface RestoreRecord {
  id: number;
  backup_history_id: number;
  safety_backup_history_id?: number | null;

  backup_source: RestoreBackupSource | null;
  safety_backup: RestoreBackupSource | null;

  status: RestoreStatus;
  current_step: RestoreStep | null;

  performed_by: {
    id: number;
    name: string;
  } | null;

  started_at: string | null;
  finished_at: string | null;
  created_at: string;

  failure_message: string | null;

  rollback_status: RestoreRollbackStatus | null;
  rollback_failure_message: string | null;
}

// ==========================================
// RESTORE FILTERS
// ==========================================

export interface RestoreFilters {
  status: RestoreStatus | "all";
  backupHistoryId?: string;
  startDate: string;
  endDate: string;
}

// ==========================================
// CREATE RESTORE
// ==========================================

export interface CreateRestorePayload {
  backup_history_id: number;
  confirmation: "PULIHKAN";
}

export interface CreateRestoreResult {
  id: number | null;
}
