import Search from "@/components/ui/ui-template/Search";
import Dropdown from "@/components/ui/ui-template/Dropdown";
import DateInput from "@/components/ui/ui-template/DateInput";
import type { RestoreStatus } from "../types/backup.types";
import { restoreStatusOptions } from "../constants/backupOptions";

export interface RestoreFilters {
  search: string;
  status: RestoreStatus | "all";
  backupHistoryId: string;
  startDate: string;
  endDate: string;
}
export interface SourceOption {
  label: string;
  value: string;
}
interface Props {
  filters: RestoreFilters;
  sourceOptions: SourceOption[];
  onChange: (filters: RestoreFilters) => void;
}
export default function RestoreFilter({ filters, sourceOptions, onChange }: Props) {
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_160px_160px_256px]">
      <Search
        value={filters.search}
        onChange={(search) => onChange({ ...filters, search })}
        placeholder="Cari data..."
      />
      <Dropdown
        value={filters.status}
        options={restoreStatusOptions}
        onChange={(value) => onChange({ ...filters, status: value as RestoreFilters["status"] })}
        className="w-full"
      />
      <Dropdown
        value={filters.backupHistoryId}
        options={sourceOptions}
        onChange={(backupHistoryId) => onChange({ ...filters, backupHistoryId })}
        placeholder="Back Up Sumber"
        className="w-full"
      />
      <div className="min-w-0">
        <DateInput
          variant="range"
          startValue={filters.startDate}
          endValue={filters.endDate}
          onRangeChange={({ start, end }) =>
            onChange({ ...filters, startDate: start, endDate: end })
          }
        />
      </div>
    </div>
  );
}
