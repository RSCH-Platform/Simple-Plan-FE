import { apiFetch } from "@/lib/apiFetch";
import { API_BASE_URL } from "@/config/api";
import { getToken } from "@/features/auth-login/services/authStorage";

import type { ApiMeta } from "@/types/api";

import type {
  Backup,
  BackupFilters,
  BackupSchedule,
  BackupStatus,
  BackupType,
  RestoreRecord,
  RestoreFilters,
  CreateRestorePayload,
  CreateRestoreResult,
} from "../types/backup.types";

// Mempertahankan kompatibilitas import sebelumnya.
export type { RestoreRecord } from "../types/backup.types";

// ==========================================
// API RECORDS
// ==========================================

interface BackupRecord {
  id: number | string;

  file_name?: string | null;
  filename?: string | null;
  backup_date?: string | null;
  created_at: string;

  type: BackupType;
  status: BackupStatus;

  performed_by?: string | { nama?: string; name?: string } | null;

  user?: {
    nama?: string;
    name?: string;
  } | null;

  file_size?: number | null;
  file_size_mb?: number | null;

  file_available?: boolean | null;
  file_exists?: boolean | null;
  can_download?: boolean | null;
  deleted_at?: string | null;
}

interface SettingsRecord {
  is_active: boolean;
  frequency: BackupSchedule["frequency"];
  backup_time: string | null;
  day_of_week: number | null;
  day_of_month: number | null;
}

// ==========================================
// API ERROR
// ==========================================

export class BackupApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);

    this.name = "BackupApiError";
    this.status = status;
  }
}

// ==========================================
// REQUEST HELPER
// ==========================================

async function request(path: string, options: RequestInit = {}): Promise<Response> {
  const headers = new Headers(options.headers);

  if (!headers.has("Accept")) {
    headers.set("Accept", "application/json");
  }

  const token = getToken();

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  if (options.body) {
    headers.set("Content-Type", "application/json");
  }

  const response = await apiFetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const body = await response.json().catch(() => null);

    const validation = body?.errors ? Object.values(body.errors).flat().join(" ") : "";

    const defaultMessage =
      response.status === 503
        ? "Layanan sedang tidak tersedia. Sistem mungkin sedang dalam proses pemulihan."
        : `Permintaan backup gagal (${response.status})`;

    throw new BackupApiError(validation || body?.message || defaultMessage, response.status);
  }

  return response;
}

// ==========================================
// MAP BACKUP
// ==========================================

function mapBackup(row: BackupRecord): Backup {
  const actor = row.performed_by ?? row.user;

  return {
    id: String(row.id),

    fileName: row.file_name ?? row.filename ?? `Backup #${row.id}`,

    backupDate: row.backup_date ?? row.created_at,

    type: row.type,

    status: row.status,

    performedBy:
      typeof actor === "string"
        ? actor
        : (actor?.nama ??
          actor?.name ??
          (row.type === "automatic" || row.type === "safety" ? "Sistem" : "-")),

    fileSize:
      row.file_size_mb ?? Math.round((Number(row.file_size ?? 0) / 1024 / 1024) * 100) / 100,

    fileAvailable:
      row.file_available === false
        ? false
        : row.file_exists !== false && row.can_download !== false && !row.deleted_at,
  };
}

// ==========================================
// MAP SCHEDULE
// ==========================================

function mapSchedule(row: SettingsRecord): BackupSchedule {
  return {
    enabled: row.is_active,

    frequency: row.frequency,

    time: row.backup_time?.slice(0, 5) ?? "02:00",

    dayOfWeek: row.day_of_week ?? 1,

    dayOfMonth: row.day_of_month ?? 1,
  };
}

// ==========================================
// BACKUP SERVICE
// ==========================================

export const backupService = {
  // ========================================
  // GET RESTORE HISTORIES
  // ========================================

  async getRestores(
    page: number,
    filters: RestoreFilters,
    signal?: AbortSignal,
  ): Promise<{
    data: RestoreRecord[];
    meta: ApiMeta;
  }> {
    const query = new URLSearchParams({
      page: String(page),
      per_page: "10",
    });

    if (filters.status !== "all") {
      query.set("status", filters.status);
    }

    if (filters.backupHistoryId && filters.backupHistoryId !== "all") {
      query.set("backup_history_id", filters.backupHistoryId);
    }

    if (filters.startDate) {
      query.set("start_date", filters.startDate);
    }

    if (filters.endDate) {
      query.set("end_date", filters.endDate);
    }

    const response = await request(`/restores?${query}`, { signal });

    const body = await response.json();

    if (!Array.isArray(body.data) || !body.meta) {
      throw new Error("Format riwayat pemulihan tidak sesuai.");
    }

    return {
      data: body.data,
      meta: body.meta,
    };
  },

  // ========================================
  // GET RESTORE DETAIL
  // ========================================

  async getRestore(id: string, signal?: AbortSignal): Promise<RestoreRecord> {
    const response = await request(`/restores/${encodeURIComponent(id)}`, { signal });

    const body = await response.json();

    if (!body.data || body.data.id == null) {
      throw new Error("Format detail pemulihan tidak sesuai.");
    }

    return body.data;
  },

  // ========================================
  // CREATE RESTORE
  // ========================================

  async createRestore(id: string, confirmation: string): Promise<CreateRestoreResult> {
    // Validasi konfirmasi yang diketik pengguna.
    if (confirmation !== "PULIHKAN") {
      throw new Error("Ketik PULIHKAN untuk melanjutkan pemulihan.");
    }

    // Validasi ID backup.
    const backupId = Number(id);

    if (!Number.isSafeInteger(backupId) || backupId <= 0) {
      throw new Error("ID file backup tidak valid.");
    }

    // Konfirmasi API mengikuti kontrak backend.
    // Input pengguna: PULIHKAN
    // Payload backend: RESTORE

    const payload: CreateRestorePayload = {
      backup_history_id: backupId,
      confirmation: "RESTORE",
    };

    const response = await request("/restores", {
      method: "POST",
      body: JSON.stringify(payload),
    });

    const body = await response.json().catch(() => null);

    const restoreId = body?.data?.id ?? body?.data?.restore_id ?? body?.restore_id ?? body?.id;

    const numericId = Number(restoreId);

    return {
      id: Number.isSafeInteger(numericId) && numericId > 0 ? numericId : null,
    };
  },

  // ========================================
  // GET BACKUPS
  // ========================================

  async getBackups(
    page = 1,
    perPage = 10,
    filters?: BackupFilters,
    signal?: AbortSignal,
  ): Promise<{
    backups: Backup[];
    meta: ApiMeta;
  }> {
    const query = new URLSearchParams({
      page: String(page),
      per_page: String(perPage),
    });

    if (filters?.type && filters.type !== "all") {
      query.set("type", filters.type);
    }

    if (filters?.status && filters.status !== "all") {
      query.set("status", filters.status);
    }

    if (filters?.startDate) {
      query.set("date_from", filters.startDate);
    }

    if (filters?.endDate) {
      query.set("date_to", filters.endDate);
    }

    const response = await request(`/backups?${query}`, { signal });

    const body = await response.json();

    const collection = Array.isArray(body.data) ? body : body.data;

    if (!collection || !Array.isArray(collection.data)) {
      throw new Error("Format riwayat backup tidak sesuai.");
    }

    const pagination = collection.meta ?? collection;

    return {
      backups: collection.data.map(mapBackup),

      meta: {
        current_page: Number(pagination.current_page ?? page),

        last_page: Number(pagination.last_page ?? 1),

        per_page: Number(pagination.per_page ?? perPage),

        total: Number(pagination.total ?? collection.data.length),

        from: pagination.from ?? null,

        to: pagination.to ?? null,

        path: pagination.path ?? `${API_BASE_URL}/backups`,

        links: Array.isArray(pagination.links) ? pagination.links : [],
      },
    };
  },

  // ========================================
  // GET SCHEDULE
  // ========================================

  async getSchedule(): Promise<BackupSchedule> {
    const response = await request("/backup-settings");

    const body = await response.json();

    return mapSchedule(body.data ?? body);
  },

  // ========================================
  // SAVE SCHEDULE
  // ========================================

  async saveSchedule(data: BackupSchedule): Promise<void> {
    await request("/backup-settings", {
      method: "PUT",

      body: JSON.stringify({
        is_active: data.enabled,

        frequency: data.frequency,

        backup_time: data.time,

        ...(data.frequency === "weekly"
          ? {
              day_of_week: data.dayOfWeek,
            }
          : {}),

        ...(data.frequency === "monthly"
          ? {
              day_of_month: data.dayOfMonth,
            }
          : {}),
      }),
    });
  },

  // ========================================
  // CREATE BACKUP
  // ========================================

  async createBackup(): Promise<void> {
    await request("/backups", {
      method: "POST",
    });
  },

  // ========================================
  // DELETE BACKUP
  // ========================================

  async deleteBackup(id: string): Promise<void> {
    await request(`/backups/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  },

  // ========================================
  // DOWNLOAD BACKUP
  // ========================================

  async downloadBackup(id: string, fileName: string): Promise<void> {
    const response = await request(`/backups/${encodeURIComponent(id)}/download`, {
      headers: {
        Accept: "application/zip",
      },
    });

    const url = URL.createObjectURL(await response.blob());

    const link = document.createElement("a");

    link.href = url;

    link.download = fileName.endsWith(".zip") ? fileName : `backup-${id}.zip`;

    document.body.appendChild(link);

    link.click();

    link.remove();

    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  },
};
