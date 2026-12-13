import Search from "@/components/ui/ui-template/Search";
import Dropdown from "@/components/ui/ui-template/Dropdown";
import DateInput from "@/components/ui/ui-template/DateInput";

import { backupTypeOptions, backupStatusOptions } from "../constants/backupOptions";

import type { BackupFilters, BackupType, BackupStatus } from "../types/backup.types";

interface BackupFilterProps {
  filters: BackupFilters;
  onChange: (filters: BackupFilters) => void;
  mode?: "backup" | "restore";
}

const restoreSourceOptions = [
  { label: "Back Up Sumber", value: "all" },
  { label: "Manual", value: "manual" },
  { label: "Otomatis", value: "automatic" },
];

const restoreStatusOptions = [
  { label: "Semua status", value: "all" },
  { label: "Menunggu", value: "pending" },
  { label: "Diproses", value: "processing" },
  { label: "Berhasil", value: "success" },
  { label: "Gagal", value: "failed" },
];

export default function BackupFilter({ filters, onChange, mode = "backup" }: BackupFilterProps) {
  const isRestore = mode === "restore";

  const updateFilter = <K extends keyof BackupFilters>(key: K, value: BackupFilters[K]) => {
    onChange({
      ...filters,
      [key]: value,
    });
  };

  // ==========================================
  // TYPE / SOURCE FILTER
  // ==========================================

  const typeFilter = (
    <Dropdown
      value={filters.type}
      options={isRestore ? restoreSourceOptions : backupTypeOptions}
      onChange={(value) => updateFilter("type", value as BackupType | "all")}
      className="w-full"
    />
  );

  // ==========================================
  // STATUS FILTER
  // ==========================================

  const statusFilter = (
    <Dropdown
      value={filters.status}
      options={isRestore ? restoreStatusOptions : backupStatusOptions}
      onChange={(value) => updateFilter("status", value as BackupStatus | "all")}
      className="w-full"
    />
  );

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div
      className="
        grid grid-cols-1 gap-3
        md:grid-cols-2
        xl:grid-cols-[minmax(0,1fr)_160px_160px_256px]
      "
    >
      {/* SEARCH */}

      <Search
        value={filters.search}
        onChange={(value) => updateFilter("search", value)}
        placeholder={"Cari data..."}
      />

      {/* FILTER ORDER */}

      {isRestore ? (
        <>
          {statusFilter}
          {typeFilter}
        </>
      ) : (
        <>
          {typeFilter}
          {statusFilter}
        </>
      )}

      {/* DATE FILTER */}

      <div className="min-w-0">
        <DateInput
          variant="range"
          startValue={filters.startDate}
          endValue={filters.endDate}
          onRangeChange={({ start, end }) => {
            onChange({
              ...filters,
              startDate: start,
              endDate: end,
            });
          }}
        />
      </div>
    </div>
  );
}
