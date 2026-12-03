import { useEffect, useState } from "react";

import {
  IconCalendar,
  IconUser,
  IconHistory,
  IconAlertCircle,
  IconLoader2,
} from "@tabler/icons-react";

import { cn } from "@/lib/utils";

import { getAssetMaintenanceHistories, type AssetMaintenanceHistory } from "../services/searchApi";

interface MaintenanceHistorySectionProps {
  assetId: number | string | null;
}

interface MaintenanceHistoryContentProps {
  assetId: number;
}

// ==========================================
// FORMAT TANGGAL
// ==========================================

function formatMaintenanceDate(date: string | null): string {
  if (!date) return "-";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "-";
  }

  return parsedDate.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  });
}

// ==========================================
// VALIDASI ID INVENTARIS
// ==========================================

export default function MaintenanceHistorySection({ assetId }: MaintenanceHistorySectionProps) {
  const numericAssetId = Number(assetId);

  const isValidAssetId = Number.isSafeInteger(numericAssetId) && numericAssetId > 0;

  // Tidak ditampilkan jika belum memilih aset
  // atau ID inventaris tidak valid.
  if (!isValidAssetId) {
    return null;
  }

  return <MaintenanceHistoryContent key={numericAssetId} assetId={numericAssetId} />;
}

// ==========================================
// KOMPONEN RIWAYAT MAINTENANCE
// ==========================================

function MaintenanceHistoryContent({ assetId }: MaintenanceHistoryContentProps) {
  const [histories, setHistories] = useState<AssetMaintenanceHistory[]>([]);

  const [isLoading, setIsLoading] = useState(true);

  const [error, setError] = useState("");

  // ==========================================
  // FETCH RIWAYAT MAINTENANCE
  // ==========================================

  useEffect(() => {
    const controller = new AbortController();

    const fetchMaintenanceHistories = async () => {
      try {
        const data = await getAssetMaintenanceHistories(assetId, controller.signal);

        if (!controller.signal.aborted) {
          setHistories(data);
        }
      } catch (error) {
        if (controller.signal.aborted) return;

        console.error("Gagal mengambil riwayat maintenance:", error);

        setError("Gagal memuat riwayat maintenance.");

        setHistories([]);
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    };

    void fetchMaintenanceHistories();

    return () => {
      controller.abort();
    };
  }, [assetId]);

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div
      className="
        overflow-hidden rounded-2xl
        border border-slate-200
        bg-white
        dark:border-slate-700
        dark:bg-slate-900
      "
    >
      {/* HEADER */}
      <div
        className="
          border-b border-slate-100
          px-5 py-4
          dark:border-slate-700
        "
      >
        <h2
          className="
            text-xs font-semibold
            uppercase tracking-wider
            text-text-secondary
          "
        >
          Riwayat Maintenance
        </h2>
      </div>

      {/* BODY */}
      <div className="px-5 py-4">
        {/* LOADING STATE */}
        {isLoading ? (
          <div className="flex items-center justify-center gap-2 py-6">
            <IconLoader2 size={19} className="animate-spin text-primary-600" />

            <p className="text-sm text-text-secondary">Memuat riwayat maintenance...</p>
          </div>
        ) : error ? (
          /* ERROR STATE */
          <div
            role="alert"
            className="
              flex items-center gap-2
              rounded-lg bg-red-50
              px-4 py-3
              text-sm text-red-500
              dark:bg-red-900/20
            "
          >
            <IconAlertCircle size={19} className="shrink-0" />

            <span>{error}</span>
          </div>
        ) : histories.length === 0 ? (
          /* EMPTY STATE */
          <div
            className="
              flex flex-col items-center
              justify-center gap-2 py-6
              text-center
            "
          >
            <div
              className="
                flex h-11 w-11 items-center
                justify-center rounded-full
                bg-slate-100 text-slate-400
                dark:bg-slate-800
              "
            >
              <IconHistory size={22} strokeWidth={1.7} />
            </div>

            <p className="text-sm font-medium text-text-secondary">Belum Ada Riwayat Maintenance</p>

            <p className="text-xs text-slate-400">
              Inventaris ini belum memiliki riwayat pemeliharaan.
            </p>
          </div>
        ) : (
          /* MAINTENANCE TIMELINE */
          <div className="relative">
            {/* GARIS TIMELINE */}
            <div
              aria-hidden="true"
              className="
                absolute bottom-3 left-1.25
                top-3 w-px
                bg-slate-200
                dark:bg-slate-700
              "
            />

            <div className="space-y-3">
              {histories.map((history, index) => (
                <div key={history.id} className="relative pl-6">
                  {/* TITIK TIMELINE */}
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute left-0 top-3 h-3 w-3 rounded-full ring-4",

                      index === 0
                        ? "bg-blue-500 ring-blue-100 dark:ring-blue-900/40"
                        : "bg-slate-300 ring-slate-100 dark:bg-slate-500 dark:ring-slate-800",
                    )}
                  />

                  {/* CARD RIWAYAT */}
                  <div
                    className="
                      rounded-xl
                      border border-slate-200
                      bg-[#F7F9FB]
                      p-4
                      dark:border-slate-700
                      dark:bg-slate-800/50
                    "
                  >
                    {/* TANGGAL MAINTENANCE */}
                    <div
                      className="
                        flex items-center gap-2
                        text-xs text-text-secondary
                      "
                    >
                      <IconCalendar
                        size={15}
                        strokeWidth={1.7}
                        className="shrink-0 text-slate-400"
                      />

                      <span>{formatMaintenanceDate(history.executed_at)}</span>
                    </div>

                    {/* JENIS PEMELIHARAAN */}
                    <div className="mt-3">
                      <p
                        className="
                          text-[10px] font-medium
                          uppercase tracking-wider
                          text-slate-500
                          dark:text-slate-400
                        "
                      >
                        Jenis Pemeliharaan
                      </p>

                      <p
                        className="
                          mt-1 whitespace-pre-wrap
                          wrap-break-word text-xs
                          leading-relaxed
                          text-text-secondary
                        "
                      >
                        {history.work_description || "-"}
                      </p>
                    </div>

                    {/* KONDISI SETELAH PEMELIHARAAN */}
                    <div className="mt-3">
                      <p
                        className="
                          text-[10px] font-medium
                          uppercase tracking-wider
                          text-slate-500
                          dark:text-slate-400
                        "
                      >
                        Kondisi Setelah Pemeliharaan
                      </p>

                      <p className="mt-1 text-xs text-text-secondary">
                        {history.post_maintenance_condition || "-"}
                      </p>
                    </div>

                    {/* PETUGAS */}
                    <div
                      className="
                        mt-3 flex items-center gap-2
                        text-xs
                      "
                    >
                      <IconUser size={15} strokeWidth={1.7} className="shrink-0 text-slate-400" />

                      <p className="min-w-0 wrap-break-word text-text-secondary">
                        <span className="text-slate-500 dark:text-slate-400">Petugas:</span>{" "}
                        {history.executor_name || "-"}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
