import { apiFetch } from "@/lib/apiFetch";
import { getToken } from "@/features/auth-login/services/authStorage";

function authHeaders(): HeadersInit {
  const token = getToken();

  return {
    Accept: "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function getJson(url: string, signal?: AbortSignal): Promise<unknown> {
  const response = await apiFetch(url, {
    method: "GET",
    credentials: "include",
    headers: authHeaders(),
    signal,
  });

  if (!response.ok) {
    throw new Error(`Gagal memuat data: HTTP ${response.status}`);
  }

  return response.json();
}

type PaginatedResponse<T> = {
  data: T[];
  last_page?: number; // Pagination lokasi dan master
  meta?: {
    last_page?: number; // Pagination /assets
  };
};

// ==========================================
// HELPER PAGINATION
// Mengambil seluruh halaman dari API.
// ==========================================

async function getAllPages<T>(
  path: string,
  params: URLSearchParams = new URLSearchParams(),
  signal?: AbortSignal,
): Promise<T[]> {
  const records: T[] = [];
  let page = 1;

  while (true) {
    signal?.throwIfAborted();

    const query = new URLSearchParams(params);

    query.set("per_page", "100");
    query.set("page", String(page));

    const result = (await getJson(`${path}?${query.toString()}`, signal)) as PaginatedResponse<T>;

    if (!result || !Array.isArray(result.data)) {
      throw new Error("Format data dari server tidak valid.");
    }

    records.push(...result.data);

    const lastPage = result.meta?.last_page ?? result.last_page ?? 1;

    if (!Number.isSafeInteger(lastPage) || lastPage < 1) {
      throw new Error("Informasi pagination dari server tidak valid.");
    }

    if (page >= lastPage) {
      break;
    }

    page += 1;
  }

  return records;
}

// ==========================================
// SEARCH USERS
// ==========================================

export interface SearchedUser {
  id: number;
  name: string;
  unit: {
    id: number;
    unit_name: string;
  } | null;
}

export async function searchUsersByName(name: string): Promise<SearchedUser[]> {
  const query = new URLSearchParams({ name });

  const result = (await getJson(`/api/v1/users/search?${query}`)) as {
    data?: SearchedUser[];
  };

  return Array.isArray(result.data) ? result.data : [];
}

export interface SearchedAsset {
  id: number;
  asset_number: string;
  name: string;
  location?: string;
  unit_id?: number;
}

export async function searchAssets(
  locationId: number | string,
  searchKeyword = "",
): Promise<SearchedAsset[]> {
  const params = new URLSearchParams({
    location_id: String(locationId),
    ...(searchKeyword.trim() ? { search: searchKeyword.trim() } : {}),
  });

  const result = await getJson(`/api/v1/assets/search?${params}`);

  if (Array.isArray(result)) {
    return result as SearchedAsset[];
  }

  if (result && typeof result === "object" && "data" in result) {
    const data = result.data;

    return Array.isArray(data) ? (data as SearchedAsset[]) : [];
  }

  return [];
}

export interface SearchedUnit {
  id: number;
  unit_name: string;
}

export async function searchUnits(searchKeyword = ""): Promise<SearchedUnit[]> {
  const params = new URLSearchParams(searchKeyword ? { search: searchKeyword } : {});

  const query = params.toString();

  const result = await getJson(`/api/v1/units/search${query ? `?${query}` : ""}`);

  if (Array.isArray(result)) {
    return result as SearchedUnit[];
  }

  if (result && typeof result === "object" && "data" in result) {
    const data = result.data;

    return Array.isArray(data) ? (data as SearchedUnit[]) : [];
  }

  return [];
}

// ==========================================
// LOKASI INVENTARIS
// GET /api/v1/asset-locations
// ==========================================

export interface AssetLocation {
  id: number;
  code: number;
  name: string;
}

export async function getAssetLocations(signal?: AbortSignal): Promise<AssetLocation[]> {
  return getAllPages<AssetLocation>("/api/v1/asset-locations", undefined, signal);
}

export type SearchedAssetLocation = AssetLocation;

export async function searchAssetLocations(searchKeyword = ""): Promise<SearchedAssetLocation[]> {
  const params = new URLSearchParams();

  if (searchKeyword.trim()) {
    params.set("search", searchKeyword.trim());
  }

  return getAllPages<SearchedAssetLocation>("/api/v1/asset-locations", params);
}

// ==========================================
// GET /api/v1/assets
// ==========================================

export interface AssetReference {
  id: number;
  code: number;
  name: string;
}

export interface ListedAsset {
  id: number; // ID untuk POST /tickets -> asset_id
  asset_uid: string;
  asset_code: {
    id: number;
    full_code: string;
    sequence_number: number;
    classification: AssetReference | null;
    location: AssetReference | null;
    item:
      | (AssetReference & {
          asset_classification_id?: number;
        })
      | null;
  } | null;
  detail_item?: string | null;
  brand?: string | null;
  model_specification?: string | null;
  location_detail?: string | null;
  status?: string | null;
}

export interface GetAssetsFilters {
  assetLocationId: number;
  assetItemId?: number;
  search?: string;
}

export async function getAssets(
  filters: GetAssetsFilters,
  signal?: AbortSignal,
): Promise<ListedAsset[]> {
  const params = new URLSearchParams({
    asset_location_id: String(filters.assetLocationId),
  });

  if (filters.assetItemId != null) {
    params.set("asset_item_id", String(filters.assetItemId));
  }

  if (filters.search?.trim()) {
    params.set("search", filters.search.trim());
  }

  return getAllPages<ListedAsset>("/api/v1/assets", params, signal);
}

// ==========================================
// SCAN QR / UID
// ==========================================

export interface AssetByUid {
  id: number;
  uid: string;
  classification: string;
  status: string;
  code: string | null;

  // Data asli untuk form Buat Tiket
  name: string;
  brand: string;
  location: string;

  // Detail tambahan
  detailName: string;
  detailLocation: string;

  // Data gabungan untuk halaman Detail Inventaris
  fullName: string;
  fullLocation: string;
}

interface AssetByUidResponse {
  id: number;
  uid: string;
  classification: string;
  asset_code?: string | null;
  code?: string | null;
  name?: string | null;
  detail_name?: string | null;
  brand?: string | null;
  location?: string | null;
  detail_location?: string | null;
  status?: string | null;
}

export async function getAssetByUid(uid: string): Promise<AssetByUid> {
  const cleaned = uid.trim();

  if (!cleaned) {
    throw new Error("UID inventaris tidak valid.");
  }

  const response = await apiFetch(`/api/v1/assets/uid/${encodeURIComponent(cleaned)}`, {
    method: "GET",
    credentials: "include",
    headers: authHeaders(),
  });

  if (response.status === 404) {
    throw new Error("Perangkat tidak ditemukan. Periksa QR Code yang dipindai.");
  }

  if (!response.ok) {
    throw new Error(`Gagal mengambil data inventaris: HTTP ${response.status}`);
  }

  const result = (await response.json()) as {
    data?: AssetByUidResponse;
  };

  if (
    !result.data ||
    !Number.isSafeInteger(result.data.id) ||
    result.data.id <= 0 ||
    !result.data.uid
  ) {
    throw new Error("Data inventaris dari server tidak valid.");
  }

  const asset = result.data;

  const joinDetails = (...parts: (string | null | undefined)[]) =>
    parts
      .map((part) => part?.trim())
      .filter(Boolean)
      .join(" ");

  return {
    id: asset.id,
    uid: asset.uid,
    classification: asset.classification?.trim() ?? "",
    status: asset.status?.trim() ?? "",
    code: asset.asset_code ?? asset.code ?? null,

    // Data asli untuk halaman Buat Tiket
    name: asset.name?.trim() ?? "",
    brand: asset.brand?.trim() ?? "",
    location: asset.location?.trim() ?? "",

    // Detail tambahan
    detailName: asset.detail_name?.trim() ?? "",
    detailLocation: asset.detail_location?.trim() ?? "",

    // Data gabungan untuk halaman Detail Inventaris
    fullName: joinDetails(asset.name, asset.detail_name, asset.brand),

    fullLocation: joinDetails(asset.location, asset.detail_location),
  };
}

// ==========================================
// CREATE HELPDESK TICKET
// ==========================================

export type TicketService = "tik" | "sarpras";

export interface CreateTicketPayload {
  reporter_id?: number | null;
  service: TicketService;
  asset_id?: number | null;
  description: string;
  initial_evidence?: File | null;
}

export interface CreateTicketResponse {
  message?: string;
  data?: {
    id: number;
    ticket_number?: string;
    status?: string;
    [key: string]: unknown;
  };
}

export async function createTicket(payload: CreateTicketPayload): Promise<CreateTicketResponse> {
  const formData = new FormData();

  if (payload.reporter_id != null) {
    formData.append("reporter_id", String(payload.reporter_id));
  }

  formData.append("service", payload.service);

  if (payload.asset_id != null) {
    formData.append("asset_id", String(payload.asset_id));
  }

  formData.append("description", payload.description.trim());

  if (payload.initial_evidence instanceof File) {
    formData.append("initial_evidence", payload.initial_evidence);
  }

  const response = await apiFetch("/api/v1/tickets", {
    method: "POST",
    credentials: "include",
    headers: authHeaders(),
    body: formData,
  });

  if (!response.ok) {
    const errorText = await response.text();

    console.error("Create ticket error:", response.status, errorText);

    throw new Error(`Gagal membuat tiket: HTTP ${response.status}`);
  }

  return (await response.json()) as CreateTicketResponse;
}

// ==========================================
// RIWAYAT MAINTENANCE INVENTARIS
// GET /api/v1/assets/{id}
// ==========================================

export interface AssetMaintenanceHistory {
  id: number;
  asset_maintenance_id: number;
  period: string | null;
  executed_at: string | null;
  executor_name: string | null;
  work_description: string | null;
  maintenance_result: string | null;
  post_maintenance_condition: string | null;
  photo_url: string | null;
}

interface AssetMaintenanceHistoryResponse {
  data?: {
    id: number;
    maintenance_histories?: AssetMaintenanceHistory[];
  };
}

export async function getAssetMaintenanceHistories(
  assetId: number,
  signal?: AbortSignal,
): Promise<AssetMaintenanceHistory[]> {
  if (!Number.isSafeInteger(assetId) || assetId <= 0) {
    throw new Error("ID inventaris tidak valid.");
  }

  const result = (await getJson(
    `/api/v1/assets/${encodeURIComponent(String(assetId))}`,
    signal,
  )) as AssetMaintenanceHistoryResponse;

  if (!result.data) {
    throw new Error("Data inventaris tidak ditemukan.");
  }

  const histories = result.data.maintenance_histories;

  if (!Array.isArray(histories)) {
    throw new Error("Data riwayat maintenance tidak tersedia.");
  }

  // Urutkan riwayat dari yang terbaru.
  return [...histories].sort((a, b) => {
    const dateA = Date.parse(a.executed_at ?? "");
    const dateB = Date.parse(b.executed_at ?? "");

    return (Number.isFinite(dateB) ? dateB : 0) - (Number.isFinite(dateA) ? dateA : 0);
  });
}
