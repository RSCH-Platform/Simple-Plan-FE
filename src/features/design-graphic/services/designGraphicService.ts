import type {
  CreateDesignRequestPayload,
  DesignRequestItem,
  DesignRequestStatus,
} from "../types/designGraphic.types";
import { apiFetch } from "@/lib/apiFetch";
import { getToken } from "@/features/auth-login/services/authStorage";
import type { ApiMeta } from "@/types/api";

const BULAN_PENDEK = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

export function formatTanggalIndoPendek(isoDate: string): string {
  if (!isoDate) return "-";

  const cleanDateStr = isoDate.includes("T") ? isoDate.split("T")[0] : isoDate.trim();
  const parts = cleanDateStr.split("-");
  if (parts.length === 3) {
    const year = parseInt(parts[0], 10);
    const monthIdx = parseInt(parts[1], 10) - 1;
    const day = parseInt(parts[2], 10);
    if (!isNaN(year) && !isNaN(monthIdx) && !isNaN(day) && BULAN_PENDEK[monthIdx]) {
      return `${day} ${BULAN_PENDEK[monthIdx]} ${year}`;
    }
  }

  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return isoDate;
  }
  const day = parsed.getDate();
  const month = BULAN_PENDEK[parsed.getMonth()] ?? "";
  const year = parsed.getFullYear();
  return `${day} ${month} ${year}`;
}

export const DESIGN_STATUS_LIST: DesignRequestStatus[] = [
  "Baru",
  "Ditugaskan",
  "Menunggu Persetujuan",
  "Perlu Revisi",
  "Selesai",
  "Ditolak",
];

const STATUS_MAP_FROM_API: Record<string, DesignRequestStatus> = {
  baru: "Baru",
  ditugaskan: "Ditugaskan",
  menunggu_persetujuan: "Menunggu Persetujuan",
  perlu_revisi: "Perlu Revisi",
  selesai: "Selesai",
  ditolak: "Ditolak",
};

const STATUS_MAP_TO_API: Record<string, string> = {
  Baru: "baru",
  Ditugaskan: "ditugaskan",
  "Menunggu Persetujuan": "menunggu_persetujuan",
  "Perlu Revisi": "perlu_revisi",
  Selesai: "selesai",
  Ditolak: "ditolak",
};

interface ApiDesignRequest {
  id: number;
  request_number: string;
  title: string;
  design_type: string;
  description: string;
  needed_at: string;
  status: string;
  requester?: {
    id: number;
    name: string;
  };
  unit?: {
    id: number;
    name: string;
  };
  reference_file?: {
    original_name: string;
    mime_type: string;
    size: number;
  } | null;
  created_at: string;
  updated_at: string;
}

export interface GetDesignRequestsParams {
  scope?: "mine" | "all" | "assigned";
  search?: string;
  statusFilter?: string;
  page?: number;
  per_page?: number;
}

export interface DesignRequestCollectionResponse {
  data: DesignRequestItem[];
  meta: ApiMeta;
}

export const designGraphicService = {
  async getRequests(
    paramsOrSearch: GetDesignRequestsParams | string = {},
    maybeStatusFilter = "Semua status",
  ): Promise<DesignRequestCollectionResponse> {
    let params: GetDesignRequestsParams;
    if (typeof paramsOrSearch === "string") {
      params = {
        search: paramsOrSearch,
        statusFilter: maybeStatusFilter,
      };
    } else {
      params = paramsOrSearch;
    }

    const {
      scope = "mine",
      search = "",
      statusFilter = "Semua status",
      page = 1,
      per_page = 15,
    } = params;

    const query = new URLSearchParams();
    query.set("scope", scope);
    query.set("page", String(page));
    query.set("per_page", String(per_page));

    if (search.trim()) {
      query.set("search", search.trim());
    }

    if (statusFilter && statusFilter !== "Semua status") {
      const apiStatus = STATUS_MAP_TO_API[statusFilter] || statusFilter.toLowerCase();
      query.set("status", apiStatus);
    }

    try {
      const token = getToken();
      const headers: HeadersInit = {
        Accept: "application/json",
      };
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      const response = await apiFetch(`/api/v1/design-requests?${query.toString()}`, {
        headers,
      });

      if (!response.ok) {
        throw new Error(`Gagal memuat daftar request desain (${response.status})`);
      }

      const body = (await response.json()) as {
        data: ApiDesignRequest[];
        meta?: ApiMeta;
      };

      const mappedData: DesignRequestItem[] = (body.data || []).map((raw) => ({
        id: String(raw.id),
        nomorRequest: raw.request_number,
        judulRequest: raw.title,
        jenisDesain: raw.design_type,
        deskripsiKebutuhan: raw.description,
        unit: raw.unit?.name ?? "-",
        namaPemohon: raw.requester?.name ?? "-",
        tanggalDibutuhkan: formatTanggalIndoPendek(raw.needed_at),
        tanggalDibutuhkanRaw: raw.needed_at,
        status: STATUS_MAP_FROM_API[raw.status] ?? "Baru",
        fileReferensiName: raw.reference_file?.original_name,
        createdAt: raw.created_at,
      }));

      const meta = body.meta || {
        current_page: page,
        from: mappedData.length > 0 ? (page - 1) * per_page + 1 : 0,
        last_page: Math.max(1, Math.ceil(mappedData.length / per_page)),
        per_page,
        to: (page - 1) * per_page + mappedData.length,
        total: mappedData.length,
      };

      return {
        data: mappedData,
        meta,
      };
    } catch (err) {
      console.error("Gagal memanggil API /api/v1/design-requests:", err);
      throw err;
    }
  },

  async getReportRequests(
    params: GetDesignRequestsParams = {},
  ): Promise<DesignRequestCollectionResponse> {
    const { search = "", statusFilter = "Semua status", page = 1, per_page = 15 } = params;
    const hasStatusFilter = Boolean(statusFilter && statusFilter !== "Semua status");

    const query = new URLSearchParams();
    query.set("page", String(hasStatusFilter ? 1 : page));
    query.set("per_page", String(hasStatusFilter ? 100 : per_page));
    if (search.trim()) {
      query.set("search", search.trim());
    }

    const token = getToken();
    const headers: HeadersInit = {
      Accept: "application/json",
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const response = await apiFetch(`/api/v1/design-reports?${query.toString()}`, {
      headers,
    });

    if (!response.ok) {
      throw new Error(`Gagal memuat rekap desain (${response.status})`);
    }

    const body = (await response.json()) as {
      data?: {
        requests?: {
          data?: Array<{
            id: number;
            request_number: string;
            title: string;
            unit?: { id: number; name: string } | null;
            status: string;
            created_at?: string;
            completed_at?: string | null;
          }>;
          meta?: ApiMeta;
        };
      };
    };

    const rawRows = body.data?.requests?.data ?? [];
    let mappedData: DesignRequestItem[] = rawRows.map((raw) => ({
      id: String(raw.id),
      nomorRequest: raw.request_number,
      judulRequest: raw.title,
      jenisDesain: "-",
      deskripsiKebutuhan: "-",
      unit: raw.unit?.name ?? "-",
      namaPemohon: "-",
      tanggalDibutuhkan: formatTanggalIndoPendek(raw.completed_at || raw.created_at || ""),
      tanggalDibutuhkanRaw: raw.completed_at || raw.created_at || "",
      status: STATUS_MAP_FROM_API[raw.status] ?? "Baru",
      createdAt: raw.created_at,
    }));

    if (hasStatusFilter) {
      mappedData = mappedData.filter((item) => item.status === statusFilter);
    }

    const meta = body.data?.requests?.meta || {
      current_page: page,
      from: mappedData.length > 0 ? (page - 1) * per_page + 1 : 0,
      last_page: 1,
      per_page,
      to: mappedData.length,
      total: mappedData.length,
    };

    return {
      data: mappedData,
      meta: hasStatusFilter
        ? {
            current_page: 1,
            from: mappedData.length > 0 ? 1 : 0,
            last_page: 1,
            per_page: mappedData.length || per_page,
            to: mappedData.length,
            total: mappedData.length,
          }
        : meta,
    };
  },

  async createRequest(payload: CreateDesignRequestPayload): Promise<DesignRequestItem> {
    const token = getToken();
    const formData = new FormData();
    formData.append("title", payload.judulRequest.trim());
    formData.append("design_type", payload.jenisDesain.trim());
    formData.append("description", payload.deskripsiKebutuhan.trim());
    formData.append("needed_at", payload.tanggalDibutuhkan);
    if (payload.fileReferensi) {
      formData.append("reference_file", payload.fileReferensi);
    }

    try {
      const headers: HeadersInit = {
        Accept: "application/json",
      };
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      const response = await apiFetch("/api/v1/design-requests", {
        method: "POST",
        headers,
        body: formData,
      });

      if (response.ok) {
        const body = (await response.json()) as { data: ApiDesignRequest };
        const raw = body.data;
        const createdItem: DesignRequestItem = {
          id: String(raw.id),
          nomorRequest: raw.request_number,
          judulRequest: raw.title,
          jenisDesain: raw.design_type,
          deskripsiKebutuhan: raw.description,
          unit: raw.unit?.name ?? "-",
          namaPemohon: raw.requester?.name ?? "-",
          tanggalDibutuhkan: formatTanggalIndoPendek(raw.needed_at),
          tanggalDibutuhkanRaw: raw.needed_at,
          status: STATUS_MAP_FROM_API[raw.status] ?? "Baru",
          fileReferensiName: raw.reference_file?.original_name,
          createdAt: raw.created_at,
        };

        return createdItem;
      } else {
        const errorBody = (await response.json().catch(() => null)) as {
          message?: string;
          errors?: Record<string, string[]>;
        } | null;

        console.error("Gagal membuat request via API:", response.status, errorBody);
        const errorMsg =
          errorBody?.message ||
          (errorBody?.errors
            ? Object.values(errorBody.errors).flat().join(", ")
            : `Gagal membuat request desain (${response.status})`);
        throw new Error(errorMsg);
      }
    } catch (err) {
      console.error("Error createRequest:", err);
      throw err;
    }
  },
};
