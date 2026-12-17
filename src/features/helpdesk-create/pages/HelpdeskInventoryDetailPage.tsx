import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import { IconArrowLeft, IconMapPin, IconAlertCircle, IconLoader2 } from "@tabler/icons-react";

import Button from "@/components/ui/ui-template/Button";

import MaintenanceHistorySection from "../components/MaintenanceHistorySection";

import { getAssetByUid, type AssetByUid } from "../services/searchApi";

export default function HelpdeskInventoryDetailPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const uid = searchParams.get("uid")?.trim() ?? "";

  const [asset, setAsset] = useState<AssetByUid | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryKey, setRetryKey] = useState(0);

  // ==========================================
  // GET ASSET BY UID
  // ==========================================

  useEffect(() => {
    let cancelled = false;

    const fetchAsset = async () => {
      setIsLoading(true);
      setError("");
      setAsset(null);

      if (!uid) {
        setError("UID inventaris tidak ditemukan.");
        setIsLoading(false);
        return;
      }

      try {
        const result = await getAssetByUid(uid);

        if (cancelled) return;

        setAsset(result);
      } catch (err) {
        if (cancelled) return;

        setError(err instanceof Error ? err.message : "Gagal mengambil detail inventaris.");
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    void fetchAsset();

    return () => {
      cancelled = true;
    };
  }, [uid, retryKey]);

  // ==========================================
  // NAVIGASI KE FORM BUAT TIKET
  // ==========================================

  const handleCreateTicket = () => {
    if (!asset || isLoading) return;

    navigate("/helpdesk/create", {
      state: {
        scannedAsset: asset,
      },
    });
  };

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div className="min-h-dvh bg-background">
      <div className="mx-auto w-full max-w-250 px-6 py-5 sm:px-6 lg:px-0">
        {/* HEADER */}
        <div className="mb-5 flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="
              text-slate-100
              dark:text-slate-700
              hover:bg-primary-500
              dark:hover:bg-slate-500
              bg-primary-600
              dark:bg-slate-100
              p-1
              rounded-lg
            "
            aria-label="Kembali"
          >
            <IconArrowLeft size={20} strokeWidth={2} />
          </button>

          <h1 className="font-semibold text-primary-600 dark:text-slate-100">Detail Inventaris</h1>
        </div>

        {/* DETAIL CARD */}
        <div
          className="
            overflow-hidden rounded-2xl
            border border-slate-200
            bg-white
            dark:border-slate-700
            dark:bg-slate-900
          "
        >
          {/* HEADER CARD */}
          <div
            className="
              flex items-center justify-between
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
              Detail Inventaris
            </h2>

            {asset && !isLoading && (
              <span
                className="
                  rounded-md
                  bg-emerald-50 px-2.5 py-1
                  text-xs font-medium text-emerald-700
                  dark:bg-emerald-500/10
                  dark:text-emerald-400
                "
              >
                Ditemukan
              </span>
            )}
          </div>

          {/* LOADING */}
          {isLoading && (
            <div className="flex items-center justify-center gap-2 px-5 py-10">
              <IconLoader2 size={19} className="animate-spin text-primary-600 dark:text-blue-400" />

              <p className="text-sm text-text-secondary">Memuat data inventaris...</p>
            </div>
          )}

          {/* ERROR */}
          {!isLoading && error && (
            <div className="px-5 py-4">
              <div
                role="alert"
                className="
                  flex items-start gap-2
                  rounded-lg bg-red-50
                  px-4 py-3
                  text-sm text-red-600
                  dark:bg-red-900/20
                  dark:text-red-400
                "
              >
                <IconAlertCircle size={19} strokeWidth={1.7} className="shrink-0" />

                <span>{error}</span>
              </div>

              <button
                type="button"
                onClick={() => setRetryKey((prev) => prev + 1)}
                className="
                  mt-3 text-sm font-medium
                  text-primary-600
                  transition-colors
                  hover:underline
                  dark:text-blue-400
                "
              >
                Coba Lagi
              </button>
            </div>
          )}

          {/* DATA INVENTARIS */}
          {!isLoading && asset && (
            <div
              className="
                divide-y divide-slate-100
                px-5
                dark:divide-slate-700
              "
            >
              {/* NOMOR INVENTARIS */}
              <div className="py-4">
                <p
                  className="
                    mb-1.5 text-[11px] font-medium
                    uppercase tracking-wider
                    text-slate-500 dark:text-slate-400
                  "
                >
                  Nomor Inventaris
                </p>

                <p className="text-sm font-medium text-text-title">
                  {asset.code ?? "Belum memiliki kode"}
                </p>
              </div>

              {/* NAMA INVENTARIS */}
              <div className="py-4">
                <p
                  className="
                    mb-1.5 text-[11px] font-medium
                    uppercase tracking-wider
                    text-slate-500 dark:text-slate-400
                  "
                >
                  Nama Inventaris
                </p>

                <p className="text-sm font-medium text-text-title">{asset.fullName || "—"}</p>
              </div>

              {/* MEREK INVENTARIS */}
              <div className="py-4">
                <p
                  className="
                    mb-1.5 text-[11px] font-medium
                    uppercase tracking-wider
                    text-slate-500 dark:text-slate-400
                  "
                >
                  Merek Inventaris
                </p>

                <p className="text-sm font-medium text-text-title">{asset.brand || "—"}</p>
              </div>

              {/* LOKASI INVENTARIS */}
              <div className="py-4">
                <p
                  className="
                    mb-1.5 text-[11px] font-medium
                    uppercase tracking-wider
                    text-slate-500 dark:text-slate-400
                  "
                >
                  Lokasi Inventaris
                </p>

                <div className="flex items-start gap-2">
                  <IconMapPin
                    size={17}
                    strokeWidth={1.7}
                    className="mt-0.5 shrink-0 text-slate-400"
                  />

                  <p className="text-sm leading-5 text-text-title">{asset.fullLocation || "—"}</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* RIWAYAT MAINTENANCE */}
        {!isLoading && !error && asset && (
          <div className="mt-5">
            <MaintenanceHistorySection key={asset.id} assetId={asset.id} />
          </div>
        )}

        <div className="mt-5 w-full">
          <Button
            type="button"
            label="Buat Tiket"
            variant="primary"
            disabled={!asset || isLoading}
            onClick={handleCreateTicket}
            className="w-full"
          />
        </div>
      </div>
    </div>
  );
}
