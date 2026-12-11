import { BACKEND_URL } from "@/config/api";
import { apiFetch } from "@/lib/apiFetch";
import { toIsoDateTimeWithOffset } from "@/lib/dateTime";
import { getAssetClassifications, getAssets } from "@/features/inventaris/services/inventarisApi";
import { clearAuth, getToken, getUser } from "@/features/auth-login/services/authStorage";
import type { ApiAsset } from "@/features/inventaris/types/inventaris";
import type {
  ApiMaintenanceItem,
  AssetMaintenanceOption,
  CreateMaintenanceSchedulePayload,
  HasilMaintenance,
  MaintenanceFilterState,
  MaintenanceItem,
  MaintenancePeriodOption,
  MaintenanceStatus,
  OfficerOption,
  UpdateMaintenanceSchedulePayload,
} from "../types/maintenance.types";

const API_BASE_URL = "/api/v1";

function getAuthHeaders(): HeadersInit {
  const token = getToken();
  return {
    Accept: "application/json",
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
}

export const periodOptions: MaintenancePeriodOption[] = [
  { label: "Mingguan", value: "weekly" },
  { label: "Bulanan", value: "monthly" },
  { label: "3 Bulan", value: "quarterly" },
  { label: "6 Bulan", value: "semiannually" },
  { label: "1 Tahun", value: "yearly" },
];

export function formatPeriod(raw?: string): string {
  if (!raw) return "-";
  const found = periodOptions.find((p) => p.value.toLowerCase() === raw.toLowerCase());
  if (found) return found.label;
  return raw;
}

export function formatPeriodToApi(val?: string): string {
  if (!val) return "monthly";
  const found = periodOptions.find(
    (p) =>
      p.label.toLowerCase() === val.toLowerCase() || p.value.toLowerCase() === val.toLowerCase(),
  );
  return found ? found.value : val;
}

function formatDateDisplay(dateStr?: string): string {
  if (!dateStr) return "-";
  const dateObj = new Date(dateStr);
  if (isNaN(dateObj.getTime())) return dateStr;
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "Mei",
    "Jun",
    "Jul",
    "Ags",
    "Sep",
    "Okt",
    "Nov",
    "Des",
  ];
  return `${String(dateObj.getDate()).padStart(2, "0")} ${months[dateObj.getMonth()]} ${dateObj.getFullYear()}`;
}

function formatFileSize(bytes?: number | null): string {
  if (bytes === undefined || bytes === null || isNaN(bytes)) return "-";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function mapApiMaintenanceToItem(item: ApiMaintenanceItem): MaintenanceItem {
  const latestLog = item.logs && item.logs.length > 0 ? item.logs[0] : null;

  const rawStatus =
    typeof item.status === "object" && item.status !== null
      ? item.status.value
      : String(item.status || "terjadwal");

  let statusFormatted: MaintenanceStatus = "Terjadwal";
  if (rawStatus.toLowerCase() === "selesai") {
    statusFormatted = "Selesai";
  } else if (rawStatus.toLowerCase() === "terlambat") {
    statusFormatted = "Terlambat";
  }

  const fullCode = item.asset_code?.full_code || `AST-${item.asset_code_id}`;
  const itemName =
    item.asset_code?.asset_item?.name ||
    item.asset_code?.item?.name ||
    `Aset #${item.asset_code_id}`;

  let hasilMaintenance: HasilMaintenance | null = null;
  if (latestLog) {
    const rawPhotoKey =
      latestLog.photo_url ||
      latestLog.proof_photo_url ||
      latestLog.proof_photo_object_key ||
      latestLog.photo_path;
    let photoUrl: string | undefined;
    if (rawPhotoKey) {
      if (/^(https?:\/\/|blob:)/i.test(rawPhotoKey)) {
        photoUrl = rawPhotoKey;
      } else {
        const cleanKey = rawPhotoKey.replace(/^\/?(storage\/)?/, "");
        photoUrl = BACKEND_URL ? `${BACKEND_URL}/storage/${cleanKey}` : `/storage/${cleanKey}`;
      }
    }

    hasilMaintenance = {
      uraianPekerjaan: latestLog.work_description || "-",
      hasilPemeliharaan: latestLog.maintenance_result || "-",
      kondisiPasca: latestLog.post_maintenance_condition || "Baik",
      waktuMulai: formatDateDisplay(latestLog.started_at || undefined),
      waktuSelesai: formatDateDisplay(latestLog.completed_at || undefined),
      fotoHasil: rawPhotoKey
        ? {
            namaFile: latestLog.proof_photo_original_name || "foto_pemeliharaan.jpg",
            ukuranFile: formatFileSize(latestLog.proof_photo_size),
            url: photoUrl,
          }
        : undefined,
    };
  }

  return {
    id: String(item.id),
    assetCodeId: item.asset_code_id,
    nomorInventaris: fullCode,
    idBarang: fullCode,
    namaBarang: itemName,
    klasifikasi: item.asset_code?.classification?.name || "-",
    lokasi: item.asset_code?.location?.name || "-",
    lokasiRuangan: item.asset_code?.location?.name || "-",
    jenisPemeliharaan: item.maintenance_type,
    periode: formatPeriod(item.period),
    periodeRaw: item.period,
    tanggalJadwal: formatDateDisplay(item.next_scheduled_date),
    tanggalJadwalRaw: item.next_scheduled_date,
    petugas: item.assigned_officer?.name || "-",
    petugasId: item.assigned_officer_id,
    status: statusFormatted,
    isActive: Boolean(item.is_active),
    hasilMaintenance,
  };
}

export const maintenanceService = {
  // Ambil daftar maintenance dari API backend
  getMaintenances: async (
    search?: string,
    filters?: Partial<MaintenanceFilterState>,
  ): Promise<MaintenanceItem[]> => {
    try {
      const query = new URLSearchParams();

      if (search && search.trim()) {
        query.set("search", search.trim());
      }

      if (filters?.status && filters.status !== "Semua status") {
        query.set("status", filters.status.toLowerCase());
      }

      if (filters?.rentangJadwal) {
        query.set("date_from", filters.rentangJadwal);
        query.set("date_to", filters.rentangJadwal);
      }

      query.set("per_page", "100");

      const queryString = query.toString();
      const url = queryString
        ? `${API_BASE_URL}/asset-maintenances?${queryString}`
        : `${API_BASE_URL}/asset-maintenances`;

      const response = await fetch(url, {
        method: "GET",
        headers: getAuthHeaders(),
      });

      if (!response.ok) {
        if (response.status === 401) {
          clearAuth();
        }
        throw new Error(`Gagal memuat jadwal maintenance (${response.status})`);
      }

      const resJson = await response.json();
      const rawList: ApiMaintenanceItem[] = Array.isArray(resJson.data)
        ? resJson.data
        : (resJson.data?.data ?? []);

      let items = rawList.map(mapApiMaintenanceToItem);

      // Client-side filtering untuk filter yang tidak didukung langsung oleh backend query
      if (filters?.klasifikasi && filters.klasifikasi !== "Semua klasifikasi") {
        items = items.filter(
          (item) => item.klasifikasi?.toLowerCase() === filters.klasifikasi?.toLowerCase(),
        );
      }
      if (filters?.lokasiRuangan && filters.lokasiRuangan !== "Semua lokasi") {
        items = items.filter(
          (item) => item.lokasiRuangan?.toLowerCase() === filters.lokasiRuangan?.toLowerCase(),
        );
      }
      if (filters?.petugas && filters.petugas !== "Semua petugas") {
        items = items.filter((item) =>
          item.petugas.toLowerCase().includes(filters.petugas!.toLowerCase()),
        );
      }

      return items;
    } catch (err) {
      console.error("Gagal memuat daftar maintenance:", err);
      return [];
    }
  },

  // Ambil detail maintenance berdasarkan ID
  getMaintenanceById: async (id: string): Promise<MaintenanceItem | null> => {
    try {
      const response = await fetch(`${API_BASE_URL}/asset-maintenances/${id}`, {
        method: "GET",
        headers: getAuthHeaders(),
      });

      if (!response.ok) {
        if (response.status === 401) {
          clearAuth();
        }
        throw new Error(`Gagal memuat detail maintenance (${response.status})`);
      }

      const resJson = await response.json();
      const item: ApiMaintenanceItem = resJson.data ?? resJson;
      return mapApiMaintenanceToItem(item);
    } catch (err) {
      console.error("Gagal memuat detail maintenance:", err);
      return null;
    }
  },

  // Toggle status aktif/nonaktif
  toggleMaintenanceStatus: async (id: string, currentActive?: boolean): Promise<boolean> => {
    const nextActive = currentActive !== undefined ? !currentActive : false;
    const response = await fetch(`${API_BASE_URL}/asset-maintenances/${id}`, {
      method: "PATCH",
      headers: getAuthHeaders(),
      body: JSON.stringify({ is_active: nextActive }),
    });

    if (!response.ok) {
      throw new Error(`Gagal mengubah status aktif (${response.status})`);
    }

    const resJson = await response.json();
    const updatedActive = resJson.data?.is_active ?? nextActive;
    return Boolean(updatedActive);
  },

  // Ambil opsi aset dengan filter berdasarkan role (TIK: Alat IT, Sarpras: Non-TIK termasuk Alat Elektronik)
  getAssetOptions: async (
    targetDomain?: "tik" | "sarpras" | string,
  ): Promise<AssetMaintenanceOption[]> => {
    try {
      const user = getUser();
      const currentRole = (user?.role || "").toLowerCase();
      const isSarpras = targetDomain
        ? targetDomain.toLowerCase().includes("sarpras")
        : currentRole.includes("sarpras");

      const classifications = await getAssetClassifications();
      let targetClassIds: number[] = [];

      if (!isSarpras) {
        // TIK hanya mencakup klasifikasi Alat IT (kode 6)
        targetClassIds = classifications
          .filter(
            (c) =>
              c.name.toLowerCase() === "alat it" ||
              c.name.toLowerCase().includes("tik") ||
              c.code === 6,
          )
          .map((c) => c.id);
      } else {
        // Sarpras mencakup klasifikasi non-TIK (Alat Elektronik, Alat Sarpras, Alat Medis, Tanah, Bangunan, dsb)
        targetClassIds = classifications
          .filter(
            (c) =>
              c.name.toLowerCase() !== "alat it" &&
              !c.name.toLowerCase().includes("tik") &&
              c.code !== 6,
          )
          .map((c) => c.id);
      }

      // Ambil aset per klasifikasi seperti di modul Inventaris
      const fetchPromises = targetClassIds.map((classId) =>
        getAssets({ asset_classification_id: classId, per_page: 100 }),
      );

      const responses = await Promise.all(fetchPromises);
      let assetList: ApiAsset[] = [];

      for (const res of responses) {
        const raw = res as unknown as { data?: unknown };
        if (Array.isArray(res.data)) {
          assetList = assetList.concat(res.data);
        } else if (
          raw.data &&
          typeof raw.data === "object" &&
          "data" in (raw.data as Record<string, unknown>) &&
          Array.isArray((raw.data as { data: unknown }).data)
        ) {
          assetList = assetList.concat((raw.data as { data: ApiAsset[] }).data);
        }
      }

      return assetList.map((asset) => {
        const fullCode = asset.asset_code?.full_code ?? `AST-${asset.id}`;
        const itemName =
          asset.asset_code?.item?.name ||
          asset.model_specification ||
          asset.brand ||
          `Aset #${asset.id}`;
        const roomLocation = asset.asset_code?.location?.name || "-";
        const locationDetail = asset.location_detail || "-";
        const assetCodeId = asset.asset_code?.id ?? asset.id;
        const clsName = asset.asset_code?.classification?.name?.toLowerCase() || "";
        const isTik =
          clsName === "alat it" ||
          clsName.includes("tik") ||
          asset.asset_code?.classification?.code === 6;

        return {
          id: asset.id,
          assetCodeId,
          fullCode,
          itemName,
          roomLocation,
          locationDetail,
          displayLabel: `${fullCode} - ${itemName}`,
          classificationName: asset.asset_code?.classification?.name,
          isTik,
        };
      });
    } catch {
      return [];
    }
  },

  // Ambil opsi petugas dengan filter berdasarkan role domain (TIK -> petugas-tik, Sarpras -> petugas-sarpras)
  getOfficerOptions: async (
    targetDomain?: "tik" | "sarpras" | string,
  ): Promise<OfficerOption[]> => {
    const user = getUser();
    const currentRole = (user?.role || "").toLowerCase();
    let domainParam = "tik";

    if (targetDomain) {
      domainParam = targetDomain.toLowerCase().includes("sarpras") ? "sarpras" : "tik";
    } else {
      domainParam = currentRole.includes("sarpras") ? "sarpras" : "tik";
    }

    const roleFilter = domainParam === "sarpras" ? "petugas-sarpras" : "petugas-tik";

    try {
      type ApiUserItem = {
        id: number;
        name?: string;
        nama?: string;
        role?: string;
        roles?: Array<{ name: string }>;
        jabatan?: string;
        status_user?: string;
      };

      const allUsers: ApiUserItem[] = [];
      let page = 1;
      let currentPage = 1;
      let lastPage = 1;

      do {
        const response = await apiFetch(
          `${API_BASE_URL}/users?filter[role]=${roleFilter}&filter[status_user]=Aktif&page=${page}`,
          {
            method: "GET",
            headers: getAuthHeaders(),
          },
        );

        if (!response.ok) {
          if (response.status === 403) {
            console.warn(
              "GET /api/v1/users mengembalikan 403 Forbidden untuk role ini (memerlukan permission users-access di backend). Menggunakan fallback daftar petugas valid.",
            );
          }
          break;
        }

        const resJson = await response.json();
        const pageData: ApiUserItem[] = Array.isArray(resJson.data?.data)
          ? resJson.data.data
          : Array.isArray(resJson.data)
            ? resJson.data
            : [];

        allUsers.push(...pageData);
        currentPage = resJson.data?.meta?.current_page ?? page;
        lastPage = resJson.data?.meta?.last_page ?? resJson.meta?.last_page ?? currentPage;
        page = currentPage + 1;
      } while (currentPage < lastPage);

      // Deduplikasi user berdasarkan id
      const uniqueUsersMap = new Map<number, ApiUserItem>();
      for (const item of allUsers) {
        if (typeof item.id === "number" && !uniqueUsersMap.has(item.id)) {
          uniqueUsersMap.set(item.id, item);
        }
      }

      const allowedRoles =
        domainParam === "sarpras"
          ? ["petugas-sarpras", "petugas_sarpras"]
          : ["petugas-tik", "petugas_tik"];

      const filtered = Array.from(uniqueUsersMap.values()).filter((u) => {
        if (u.status_user && u.status_user.toLowerCase() !== "aktif") return false;
        const normalizedRole = (u.role || "").toLowerCase().trim();
        const normalizedRoles = (u.roles || []).map((r) => r.name.toLowerCase().trim());
        if (!normalizedRole && normalizedRoles.length === 0) return true;
        return (
          allowedRoles.includes(normalizedRole) ||
          normalizedRoles.some((r) => allowedRoles.includes(r))
        );
      });

      if (filtered.length > 0) {
        return filtered
          .map((u) => {
            const displayName = u.nama || u.name || `User #${u.id}`;
            const defaultRole = domainParam === "sarpras" ? "Petugas Sarpras" : "Petugas TIK";
            const roleLabel = u.jabatan || u.role || defaultRole;
            return {
              id: u.id,
              name: displayName,
              role: roleLabel,
              displayLabel: `${displayName} (${roleLabel})`,
            };
          })
          .sort((a, b) => a.name.localeCompare(b.name, "id"));
      }

      return [];
    } catch (err) {
      console.error("Gagal memuat petugas dari API:", err);
      return [];
    }
  },

  // Buat jadwal baru ke API backend
  createSchedule: async (payload: CreateMaintenanceSchedulePayload): Promise<MaintenanceItem> => {
    const assetCodeId = payload.asset_code_id ?? payload.asset_id;
    const officerId = payload.assigned_officer_id ?? payload.officer_id;
    const scheduledDate = payload.next_scheduled_date ?? payload.scheduled_date ?? "";
    const apiPeriod = formatPeriodToApi(payload.period);

    const bodyPayload = {
      asset_code_id: assetCodeId,
      assigned_officer_id: officerId,
      maintenance_type: payload.maintenance_type || "Pembersihan & Pengecekan Rutin",
      period: apiPeriod,
      next_scheduled_date: scheduledDate,
    };

    const response = await fetch(`${API_BASE_URL}/asset-maintenances`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(bodyPayload),
    });

    const resJson = await response.json();

    if (!response.ok) {
      if (response.status === 401) {
        clearAuth();
        throw new Error("Sesi login Anda telah berakhir. Silakan login kembali.");
      }
      const errorMsg =
        resJson.message ||
        (resJson.errors
          ? Object.values(resJson.errors).flat().join(", ")
          : "Gagal membuat jadwal maintenance.");
      throw new Error(errorMsg);
    }

    const createdItem: ApiMaintenanceItem = resJson.data;
    return mapApiMaintenanceToItem(createdItem);
  },

  // Update jadwal yang sudah ada ke API backend
  updateSchedule: async (
    id: string,
    payload: UpdateMaintenanceSchedulePayload & {
      jenisPemeliharaan?: string;
      periode?: string;
      tanggalJadwalRaw?: string;
      petugas?: string;
    },
  ): Promise<MaintenanceItem | null> => {
    const rawPeriod = payload.period ?? payload.periode;
    const apiPeriod = rawPeriod ? formatPeriodToApi(rawPeriod) : undefined;
    const scheduledDate =
      payload.next_scheduled_date ?? payload.scheduled_date ?? payload.tanggalJadwalRaw;
    const maintenanceType = payload.maintenance_type ?? payload.jenisPemeliharaan;

    const bodyPayload: Record<string, unknown> = {};
    if (maintenanceType !== undefined) bodyPayload.maintenance_type = maintenanceType;
    if (apiPeriod !== undefined) bodyPayload.period = apiPeriod;
    if (scheduledDate !== undefined) bodyPayload.next_scheduled_date = scheduledDate;
    if (payload.assigned_officer_id !== undefined)
      bodyPayload.assigned_officer_id = payload.assigned_officer_id;
    if (payload.is_active !== undefined) bodyPayload.is_active = payload.is_active;

    const response = await fetch(`${API_BASE_URL}/asset-maintenances/${id}`, {
      method: "PUT",
      headers: getAuthHeaders(),
      body: JSON.stringify(bodyPayload),
    });

    const resJson = await response.json();

    if (!response.ok) {
      const errorMsg =
        resJson.message ||
        (resJson.errors
          ? Object.values(resJson.errors).flat().join(", ")
          : "Gagal memperbarui jadwal.");
      throw new Error(errorMsg);
    }

    const updatedItem: ApiMaintenanceItem = resJson.data;
    return mapApiMaintenanceToItem(updatedItem);
  },

  recordMaintenanceLog: async (
    maintenanceId: string,
    payload: {
      work_description: string;
      maintenance_result: string;
      post_maintenance_condition: "Baik" | "Rusak Ringan" | "Rusak Berat";
      started_at: string;
      completed_at: string;
      photo?: File | null;
    },
  ): Promise<MaintenanceItem | null> => {
    const token = getToken();
    const formData = new FormData();
    formData.append("work_description", payload.work_description);
    formData.append("maintenance_result", payload.maintenance_result);
    formData.append("post_maintenance_condition", payload.post_maintenance_condition);
    formData.append("started_at", toIsoDateTimeWithOffset(payload.started_at));
    formData.append("completed_at", toIsoDateTimeWithOffset(payload.completed_at));
    if (payload.photo) {
      formData.append("photo", payload.photo);
    }

    const response = await fetch(`${API_BASE_URL}/asset-maintenances/${maintenanceId}/logs`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: formData,
    });

    const resJson = await response.json().catch(() => ({}));

    if (!response.ok) {
      if (response.status === 401) {
        clearAuth();
        throw new Error("Sesi login Anda telah berakhir. Silakan login kembali.");
      }
      const errorMsg =
        resJson.message ||
        (resJson.errors
          ? Object.values(resJson.errors).flat().join(", ")
          : "Gagal mencatat hasil maintenance.");
      throw new Error(errorMsg);
    }

    return await maintenanceService.getMaintenanceById(maintenanceId);
  },
};
