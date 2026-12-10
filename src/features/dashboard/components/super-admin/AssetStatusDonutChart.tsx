import { DonutChart } from "@/features/report/components/ReportCharts";
import type { AssetStatusItem } from "../../types/dashboard.types";

interface AssetStatusDonutChartProps {
  data: AssetStatusItem[];
}

export default function AssetStatusDonutChart({ data }: AssetStatusDonutChartProps) {
  const isEmpty = !data || data.length === 0 || data.every((d) => d.count === 0);
  const total = isEmpty ? 0 : data.reduce((acc, curr) => acc + curr.count, 0);

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-gray-100 bg-white p-5 md:p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <h2 className="text-base font-bold text-gray-800 dark:text-slate-100">
        Komposisi Status Aset
      </h2>

      <div className="mt-6 flex-1">
        {isEmpty ? (
          <div className="flex h-56 w-full items-center justify-center rounded-xl bg-gray-50/60 dark:bg-slate-800/30">
            <p className="text-xs text-gray-400 dark:text-slate-500">
              Tidak ada data pada periode yang dipilih.
            </p>
          </div>
        ) : (
          <div className="flex min-h-56 items-center">
            <div className="w-full">
              <DonutChart
                segments={data.map((item) => ({
                  label: item.label,
                  count: item.count,
                  color: item.color,
                }))}
                total={total}
                centerLabel="Total aset"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
