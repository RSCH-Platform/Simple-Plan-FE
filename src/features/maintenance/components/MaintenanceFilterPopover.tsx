import { useEffect, useMemo, useState } from "react";
import { IconX } from "@tabler/icons-react";
import Dropdown from "@/components/ui/ui-template/Dropdown";
import { getUser } from "@/features/auth-login/services/authStorage";
import {
  getAssetClassifications,
  getAssetLocations,
} from "@/features/inventaris/services/inventarisApi";
import { maintenanceService } from "../services/maintenanceService";
import type { MaintenanceFilterState, MaintenanceItem } from "../types/maintenance.types";

interface MaintenanceFilterPopoverProps {
  isOpen: boolean;
  onClose: () => void;
  filters: MaintenanceFilterState;
  onApply: (filters: MaintenanceFilterState) => void;
  onReset: () => void;
  items?: MaintenanceItem[];
}

const statusOptions = ["Semua status", "Terlambat", "Terjadwal", "Selesai"];

export default function MaintenanceFilterPopover({
  isOpen,
  onClose,
  filters,
  onApply,
  onReset,
  items = [],
}: MaintenanceFilterPopoverProps) {
  const [draft, setDraft] = useState<MaintenanceFilterState>({ ...filters });
  const [apiClassifications, setApiClassifications] = useState<string[]>([]);
  const [apiLocations, setApiLocations] = useState<string[]>([]);
  const [apiOfficers, setApiOfficers] = useState<string[]>([]);
  const [hasLoadedOptions, setHasLoadedOptions] = useState(false);

  useEffect(() => {
    if (!isOpen || hasLoadedOptions) return;

    let cancelled = false;
    const role = (getUser()?.role || "").toLowerCase();
    const isAdminOrKoor =
      role === "super-admin" ||
      role === "super_admin" ||
      role === "koordinator-sarpras" ||
      role === "koordinator_sarpras";

    const loadFilterOptions = async () => {
      try {
        const [classificationsRes, locationsRes, officersRes] = await Promise.all([
          getAssetClassifications().catch(() => []),
          getAssetLocations().catch(() => []),
          isAdminOrKoor
            ? maintenanceService
                .getOfficerOptions(role.includes("sarpras") ? "sarpras" : "tik")
                .catch(() => [])
            : Promise.resolve([]),
        ]);

        if (cancelled) return;

        setApiClassifications(classificationsRes.map((c) => c.name).filter(Boolean));
        setApiLocations(locationsRes.map((l) => l.name).filter(Boolean));
        setApiOfficers(officersRes.map((o) => o.name).filter(Boolean));
        setHasLoadedOptions(true);
      } catch (err) {
        console.error("Gagal memuat opsi filter maintenance:", err);
      }
    };

    void loadFilterOptions();
    return () => {
      cancelled = true;
    };
  }, [isOpen, hasLoadedOptions]);

  const klasifikasiOptions = useMemo(() => {
    const fromItems = items
      .map((i) => i.klasifikasi)
      .filter((v): v is string => Boolean(v && v !== "-"));
    const unique = Array.from(new Set([...apiClassifications, ...fromItems])).sort((a, b) =>
      a.localeCompare(b, "id"),
    );
    return ["Semua klasifikasi", ...unique];
  }, [apiClassifications, items]);

  const lokasiOptions = useMemo(() => {
    const fromItems = items
      .map((i) => i.lokasiRuangan)
      .filter((v): v is string => Boolean(v && v !== "-"));
    const unique = Array.from(new Set([...apiLocations, ...fromItems])).sort((a, b) =>
      a.localeCompare(b, "id"),
    );
    return ["Semua lokasi", ...unique];
  }, [apiLocations, items]);

  const petugasOptions = useMemo(() => {
    const fromItems = items
      .map((i) => i.petugas)
      .filter((v): v is string => Boolean(v && v !== "-"));
    const unique = Array.from(new Set([...apiOfficers, ...fromItems])).sort((a, b) =>
      a.localeCompare(b, "id"),
    );
    return ["Semua petugas", ...unique];
  }, [apiOfficers, items]);

  if (!isOpen) return null;

  const handleApply = () => {
    onApply(draft);
    onClose();
  };

  const handleReset = () => {
    const empty: MaintenanceFilterState = {
      klasifikasi: "Semua klasifikasi",
      lokasiRuangan: "Semua lokasi",
      petugas: "Semua petugas",
      status: "Semua status",
      rentangJadwal: "",
    };
    setDraft(empty);
    onReset();
    onClose();
  };

  return (
    <div className="absolute right-0 top-12 z-50 w-80 rounded-2xl border border-gray-200 bg-white p-5 shadow-2xl transition-all dark:border-slate-700 dark:bg-slate-900">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-gray-100 pb-3 dark:border-slate-800">
        <h3 className="text-sm font-semibold text-gray-800 dark:text-slate-100">
          Filter Maintenance
        </h3>
        <button
          type="button"
          onClick={onClose}
          className="rounded-md p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
        >
          <IconX size={16} />
        </button>
      </div>

      {/* Filter Body */}
      <div className="space-y-3.5 py-4">
        {/* Klasifikasi */}
        <div>
          <label className="block text-xs font-semibold text-gray-700 dark:text-slate-300 mb-1">
            Klasifikasi
          </label>
          <Dropdown
            value={draft.klasifikasi}
            options={klasifikasiOptions}
            onChange={(val) => setDraft((p) => ({ ...p, klasifikasi: val }))}
            triggerClassName="h-10 text-xs"
          />
        </div>

        {/* Lokasi Ruangan */}
        <div>
          <label className="block text-xs font-semibold text-gray-700 dark:text-slate-300 mb-1">
            Lokasi Ruangan
          </label>
          <Dropdown
            value={draft.lokasiRuangan}
            options={lokasiOptions}
            onChange={(val) => setDraft((p) => ({ ...p, lokasiRuangan: val }))}
            searchable
            searchPlaceholder="Cari lokasi..."
            triggerClassName="h-10 text-xs"
          />
        </div>

        {/* Petugas */}
        <div>
          <label className="block text-xs font-semibold text-gray-700 dark:text-slate-300 mb-1">
            Petugas
          </label>
          <Dropdown
            value={draft.petugas}
            options={petugasOptions}
            onChange={(val) => setDraft((p) => ({ ...p, petugas: val }))}
            searchable
            searchPlaceholder="Cari petugas..."
            triggerClassName="h-10 text-xs"
          />
        </div>

        {/* Status */}
        <div>
          <label className="block text-xs font-semibold text-gray-700 dark:text-slate-300 mb-1">
            Status
          </label>
          <Dropdown
            value={draft.status}
            options={statusOptions}
            onChange={(val) => setDraft((p) => ({ ...p, status: val }))}
            triggerClassName="h-10 text-xs"
          />
        </div>

        {/* Rentang Jadwal */}
        <div>
          <label className="block text-xs font-semibold text-gray-700 dark:text-slate-300 mb-1">
            Rentang Jadwal
          </label>
          <div className="relative">
            <input
              type="date"
              value={draft.rentangJadwal}
              onChange={(e) => setDraft((p) => ({ ...p, rentangJadwal: e.target.value }))}
              placeholder="mm/dd/yyyy"
              className="h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-xs text-gray-800 outline-none focus:border-primary-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            />
          </div>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="flex items-center justify-end gap-2 border-t border-gray-100 pt-3 dark:border-slate-800">
        <button
          type="button"
          onClick={handleReset}
          className="rounded-lg border border-gray-200 px-4 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          Reset
        </button>
        <button
          type="button"
          onClick={handleApply}
          className="rounded-lg bg-[#003178] px-4 py-2 text-xs font-medium text-white hover:bg-[#00255c] transition shadow-sm"
        >
          Terapkan
        </button>
      </div>
    </div>
  );
}
