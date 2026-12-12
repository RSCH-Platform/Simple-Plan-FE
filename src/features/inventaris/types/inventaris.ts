import type { ApiMeta } from "@/types/api";

export type InventarisStatus = "Digunakan" | "Tidak Digunakan" | "Dipinjam" | "Rusak" | "Aktif";
export type InventarisCondition = "Baik" | "Rusak Ringan" | "Rusak Berat";

export interface AssetClassification {
  id: number;
  code: number;
  name: string;
}

export interface AssetLocation {
  id: number;
  code: number;
  name: string;
}

export interface AssetItem {
  id: number;
  code: number;
  name: string;
}

export interface AssetCodeInfo {
  id: number;
  full_code: string;
  sequence_number: number;
  classification?: AssetClassification | null;
  location?: AssetLocation | null;
  item?: AssetItem | null;
}

export interface AssetFileInfo {
  original_name: string;
  mime_type: string;
  size: number;
  url?: string | null;
  download_url?: string | null;
  object_key?: string | null;
  path?: string | null;
}

export interface AssetHistoryInfo {
  id: number;
  event_type: string;
  old_values?: Record<string, unknown> | null;
  new_values?: Record<string, unknown> | null;
  is_location_change?: boolean;
  created_at: string;
  changed_by?: {
    id: number;
    name: string;
  } | null;
}

export interface ApiAsset {
  id: number;
  asset_uid: string;
  asset_code?: AssetCodeInfo | null;
  asset_type?: "TIK" | "Sarpras";
  detail_item?: string | null;
  serial_number?: string | null;
  brand?: string | null;
  model_specification?: string | null;
  location_detail?: string | null;
  purchase_year: number;
  status: InventarisStatus;
  condition: InventarisCondition;
  warranty_until?: string | null;
  notes?: string | null;
  photo?: AssetFileInfo | null;
  calibration_document?: AssetFileInfo | null;
  invoice_document?: AssetFileInfo | null;
  histories?: AssetHistoryInfo[];
  created_at?: string;
  updated_at?: string;
}

export interface GetAssetsParams {
  page?: number;
  per_page?: number;
  search?: string;
  asset_type?: "TIK" | "Sarpras";
  asset_classification_id?: number | string;
  classification_id?: number | string;
  asset_location_id?: number | string;
  location_id?: number | string;
  asset_item_id?: number | string;
  item_id?: number | string;
  status?: string;
  condition?: string;
  purchase_year?: number | string;
  moved_last_3_months?: boolean;
  signal?: AbortSignal;
}

export interface AssetCollectionResponse {
  data: ApiAsset[];
  links?: {
    first: string;
    last: string;
    prev: string | null;
    next: string | null;
  };
  meta?: ApiMeta;
}

export interface AssetDetailResponse {
  data: ApiAsset;
  message?: string;
}

export type BulkAssetLabelSelectionMode = "selected" | "all_filtered";

export interface BulkAssetLabelFilters {
  search?: string;
  location_id?: number;
  asset_location_id?: number;
  classification_id?: number;
  asset_classification_id?: number;
  asset_item_id?: number;
  status?: string;
  condition?: string;
  purchase_year?: number;
  year?: number;
  moved_last_3_months?: boolean;
  page?: number;
  per_page?: number;
  [key: string]: unknown;
}

export interface BulkAssetLabelExportSelectedParams {
  selection_mode: "selected";
  asset_ids: number[];
  width_mm: number;
  height_mm: number;
}

export interface BulkAssetLabelExportFilteredParams {
  selection_mode: "all_filtered";
  filters: BulkAssetLabelFilters;
  width_mm: number;
  height_mm: number;
}

export type BulkAssetLabelExportParams =
  BulkAssetLabelExportSelectedParams | BulkAssetLabelExportFilteredParams;
