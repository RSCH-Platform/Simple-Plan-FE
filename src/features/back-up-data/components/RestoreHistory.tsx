import { useEffect, useMemo, useState, type ReactNode } from "react";

import { useSearchParams } from "react-router-dom";

import {
  IconArrowLeft,
  IconFilter,
  IconRefresh,
  IconDatabaseOff,
  IconAlertCircle,
  IconCheck,
} from "@tabler/icons-react";

import Table from "@/components/ui/ui-template/Table";
import Search from "@/components/ui/ui-template/Search";
import Button from "@/components/ui/ui-template/Button";
import { useToast } from "@/components/ui/ui-template/UseToast";

import { backupService, BackupApiError } from "../services/backupService";

import { restoreStepLabels, restoreSteps } from "../constants/backupOptions";

import type { RestoreRecord, RestoreStatus } from "../types/backup.types";

import type { ApiMeta } from "@/types/api";

import BackupStatusBadge from "./BackupStatusBadge";
import BackupTablePagination from "./BackupTablePagination";
import RestoreFilter, { type RestoreFilters, type SourceOption } from "./RestoreFilter";
import RestoreFilterMobile from "./RestoreFilterMobile";
import RestoreMobileList from "./RestoreMobileList";
import { formatDate, getFileName } from "../utils/restoreHistoryUtils";

// ==========================================
// CONSTANTS
// ==========================================

const POLLING_INTERVAL = 5000;
const RETRY_INTERVAL = 15000;

const initialFilters = {
  search: "",
  status: "all" as RestoreStatus | "all",
  backupHistoryId: "all",
  startDate: "",
  endDate: "",
};

type FilterState = RestoreFilters;

// ==========================================
// ANIMATIONS
// ==========================================

const animations = `
  @keyframes restore-enter {
    from {
      opacity: 0;
      transform: translateY(5px);
    }

    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  @keyframes restore-progress {
    from {
      transform: translateX(-100%);
    }

    to {
      transform: translateX(300%);
    }
  }

  .restore-enter {
    animation: restore-enter 0.3s ease-out both;
  }

  .restore-progress-bar {
    animation: restore-progress
      1.8s ease-in-out infinite;
  }

  @media (prefers-reduced-motion: reduce) {
    .restore-enter {
      animation: none;
    }

    .restore-progress-bar {
      animation: none;
      transform: translateX(80%);
    }
  }
`;

// ==========================================
// DATE FORMAT
// ==========================================

function getSafetyFileName(record: RestoreRecord): string {
  return record.safety_backup?.file_name ?? record.safety_backup?.filename ?? "-";
}

function isRestoreActive(record: RestoreRecord): boolean {
  return (
    record.status === "pending" ||
    record.status === "processing" ||
    record.rollback_status === "processing"
  );
}

function isServiceUnavailable(error: unknown): boolean {
  return error instanceof BackupApiError && error.status === 503;
}

// ==========================================
// LOADING STATE
// ==========================================

function LoadingState({ message = "Memuat data pemulihan..." }: { message?: string }) {
  return (
    <div
      className="
        flex min-h-64 items-center
        justify-center gap-2
        text-xs text-text-secondary
      "
    >
      <IconRefresh size={18} strokeWidth={1.7} className="animate-spin text-primary-600" />

      {message}
    </div>
  );
}

// ==========================================
// ERROR STATE
// ==========================================

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="
        flex min-h-48 flex-col
        items-center justify-center
        gap-3 px-4 text-center
      "
    >
      <IconAlertCircle size={30} strokeWidth={1.5} className="text-red-500" />

      <p className="text-xs text-text-secondary">{message}</p>

      <Button type="button" label="Coba Lagi" variant="secondary" size="sm" onClick={onRetry} />
    </div>
  );
}

// ==========================================
// DETAIL CARD
// ==========================================

function DetailCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section
      className="
        restore-enter
        rounded-lg border border-med-border
        bg-table-card px-5 py-5
        shadow-sm md:px-8 md:py-6
      "
    >
      <h2
        className="
          border-b border-med-border
          pb-4 text-sm font-medium
          text-text-title
        "
      >
        {title}
      </h2>

      <div className="pt-4">{children}</div>
    </section>
  );
}

// ==========================================
// INFORMATION ROW
// ==========================================

function InformationRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div
      className="
        grid items-start gap-3
        grid-cols-[minmax(115px,1fr)_minmax(0,1.5fr)]
        text-xs leading-relaxed
        sm:grid-cols-[220px_minmax(0,1fr)]
        md:text-sm
      "
    >
      <span className="text-text-secondary">{label}</span>

      <div className="min-w-0 wrap-break-word text-text-secondary">{children}</div>
    </div>
  );
}

// ==========================================
// INDETERMINATE PROGRESS BAR
// ==========================================

function ProgressBar({ label }: { label: string }) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      className="
        relative mt-3 h-1.5 w-full
        overflow-hidden rounded-full
        bg-slate-100 dark:bg-slate-800
      "
    >
      <div
        className="
          restore-progress-bar
          absolute inset-y-0 left-0
          w-[35%] rounded-full
          bg-primary-600
        "
      />
    </div>
  );
}

// ==========================================
// RESTORE PROGRESS STEPPER
// ==========================================

function RestoreProgress({ detail }: { detail: RestoreRecord }) {
  const currentStep = detail.current_step;

  const currentIndex = currentStep ? restoreSteps.indexOf(currentStep) : -1;

  const isPending = detail.status === "pending";

  const isProcessing = detail.status === "processing";

  // ========================================
  // PENDING
  // ========================================

  if (isPending) {
    return (
      <div className="space-y-4">
        <div
          className="
            flex items-center gap-3
            rounded-lg border border-blue-100
            bg-blue-50 p-4
            dark:border-blue-900
            dark:bg-blue-950/40
          "
        >
          <IconRefresh
            size={20}
            className="
              shrink-0 text-primary-600
              motion-safe:animate-spin
            "
          />

          <div className="space-y-1">
            <p className="text-sm font-medium text-text-title">Menunggu Antrean</p>

            <p className="text-xs text-text-secondary">
              Permintaan pemulihan telah diterima dan sedang menunggu giliran untuk diproses.
            </p>
          </div>
        </div>

        <p className="text-xs text-slate-400">Status diperbarui otomatis.</p>
      </div>
    );
  }

  // ========================================
  // ROLLBACK
  // ========================================

  if (detail.rollback_status === "processing" || currentStep === "rolling_back") {
    return (
      <div className="space-y-3">
        <div className="flex items-start gap-3">
          <IconRefresh
            size={20}
            className="
              shrink-0 text-primary-600
              motion-safe:animate-spin
            "
          />

          <div className="min-w-0 flex-1">
            <p className="text-sm text-text-title">Mengembalikan Kondisi Sebelumnya</p>

            <p className="mt-1 text-xs text-text-secondary">
              Sistem sedang melakukan rollback menggunakan backup pengaman.
            </p>

            <ProgressBar label="Proses rollback" />
          </div>
        </div>

        <p className="mt-6 text-xs text-slate-400">Status dan tahapan diperbarui otomatis.</p>
      </div>
    );
  }

  // ========================================
  // NO ACTIVE STEP
  // ========================================

  if (!currentStep || currentIndex < 0) {
    return (
      <div className="space-y-2">
        <p className="text-sm text-text-secondary">
          {currentStep
            ? (restoreStepLabels[currentStep] ?? String(currentStep).replace(/_/g, " "))
            : "Menunggu informasi tahapan dari server."}
        </p>

        {isProcessing && <ProgressBar label="Proses pemulihan" />}
      </div>
    );
  }

  // ========================================
  // NORMAL RESTORE STEPS
  // ========================================

  return (
    <div>
      {restoreSteps.map((step, index) => {
        const isCompleted = isProcessing && index < currentIndex;

        const isCurrent = isProcessing && index === currentIndex;

        const isLast = index === restoreSteps.length - 1;

        return (
          <div key={step} className="relative flex gap-4">
            {/* CONNECTOR */}

            {!isLast && (
              <span
                aria-hidden="true"
                className={`
                  absolute bottom-0
                  left-2.75 top-6 w-px
                  ${isCompleted ? "bg-primary-600" : "bg-slate-200 dark:bg-slate-700"}
                `}
              />
            )}

            {/* STEP INDICATOR */}

            <div
              className={`
                relative z-10
                flex size-6 shrink-0
                items-center justify-center
                rounded-full border
                text-[10px] font-medium
                ${
                  isCompleted
                    ? `
                      border-primary-600
                      bg-primary-600 text-white
                    `
                    : isCurrent
                      ? `
                        border-primary-600
                        bg-table-card
                        text-primary-600
                      `
                      : `
                        border-med-border
                        bg-table-card
                        text-slate-400
                      `
                }
              `}
            >
              {isCompleted ? (
                <IconCheck size={13} strokeWidth={2} />
              ) : isCurrent ? (
                <span
                  className="
                    size-2 rounded-full
                    bg-primary-600
                    motion-safe:animate-pulse
                  "
                />
              ) : (
                index + 1
              )}
            </div>

            {/* STEP CONTENT */}

            <div
              className={`
                min-w-0 flex-1
                ${isLast ? "pb-0" : "pb-7"}
              `}
            >
              <p className="text-sm text-text-secondary">{restoreStepLabels[step]}</p>

              <p className="mt-0.5 text-xs text-slate-400">
                {isCompleted ? "Selesai" : isCurrent ? "Sedang berlangsung" : "Menunggu"}
              </p>

              {isCurrent && <ProgressBar label={restoreStepLabels[step]} />}
            </div>
          </div>
        );
      })}

      {/* AUTO UPDATE INFORMATION */}

      <div className="mt-8 flex items-center gap-2 text-[11px] text-slate-400">
        <IconRefresh size={13} strokeWidth={1.6} />
        Status dan tahapan diperbarui otomatis
      </div>
    </div>
  );
}

// ==========================================
// FAILURE MESSAGE
// ==========================================

function FailureMessage({ title, message }: { title: string; message: string }) {
  return (
    <div
      role="alert"
      className="
        rounded-lg border
        border-badge-denied-stroke
        bg-badge-denied-fill
        px-4 py-3
      "
    >
      <p className="mb-1.5 text-xs font-medium text-badge-denied-text">{title}</p>

      <p className="wrap-break-word text-xs leading-relaxed text-text-secondary">{message}</p>
    </div>
  );
}

// ==========================================
// RESTORE DETAIL CONTENT
// ==========================================

function RestoreDetail({ detail }: { detail: RestoreRecord }) {
  const showProgress = isRestoreActive(detail);

  const showFailure =
    detail.status === "failed" ||
    detail.rollback_status === "failed" ||
    Boolean(detail.failure_message) ||
    Boolean(detail.rollback_failure_message);

  return (
    <div className="restore-enter space-y-5">
      {/* INFORMASI PEMULIHAN */}

      <DetailCard title="Informasi Pemulihan">
        <div className="space-y-3">
          <InformationRow label="Nama File Back Up">{getFileName(detail)}</InformationRow>

          <InformationRow label="Nama File Safety Back Up">
            {getSafetyFileName(detail)}
          </InformationRow>

          <InformationRow label="Dilakukan Oleh">{detail.performed_by?.name ?? "-"}</InformationRow>

          <InformationRow label="Waktu Mulai">{formatDate(detail.started_at, true)}</InformationRow>

          <InformationRow label="Waktu Selesai">
            {formatDate(detail.finished_at, true)}
          </InformationRow>

          <InformationRow label="Status Pemulihan">
            <BackupStatusBadge status={detail.status} mode="restore" showDot />
          </InformationRow>

          {/* ROLLBACK HANYA JIKA TERSEDIA */}

          <InformationRow label="Status Rollback">
            {detail.rollback_status ? (
              <BackupStatusBadge status={detail.rollback_status} mode="rollback" showDot />
            ) : (
              <span className="text-text-secondary">-</span>
            )}
          </InformationRow>
        </div>
      </DetailCard>

      {/* TAHAPAN PEMULIHAN */}

      {showProgress && (
        <DetailCard title="Tahapan Pemulihan">
          <RestoreProgress detail={detail} />
        </DetailCard>
      )}

      {/* INFORMASI KEGAGALAN */}

      {showFailure && (
        <DetailCard title="Informasi Kegagalan">
          <div className="space-y-3">
            {(detail.failure_message || detail.status === "failed") && (
              <FailureMessage
                title="Pesan Kegagalan"
                message={detail.failure_message || "Pemulihan data gagal dilakukan."}
              />
            )}

            {(detail.rollback_failure_message || detail.rollback_status === "failed") && (
              <FailureMessage
                title="Pesan Kegagalan Rollback"
                message={detail.rollback_failure_message || "Pengembalian data gagal dilakukan."}
              />
            )}
          </div>
        </DetailCard>
      )}
    </div>
  );
}

// ==========================================
// RESTORE DETAIL PAGE
// ==========================================

function RestoreDetailPage({ id, onBack }: { id: string; onBack: () => void }) {
  const { showToast } = useToast();

  const [detail, setDetail] = useState<RestoreRecord | null>(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [retrying, setRetrying] = useState(false);

  const [refresh, setRefresh] = useState(0);

  // ========================================
  // FETCH DETAIL AND POLLING
  // ========================================

  useEffect(() => {
    const controller = new AbortController();

    let timer: number | undefined;

    let previousStatus: RestoreStatus | null = null;

    let inFlight = false;
    let nextDelay: number | null = null;

    const clearTimer = () => {
      if (timer !== undefined) window.clearTimeout(timer);
      timer = undefined;
    };

    const scheduleNext = (delay = POLLING_INTERVAL) => {
      nextDelay = delay;
    };

    async function loadDetail() {
      if (controller.signal.aborted || inFlight) return;
      clearTimer();
      inFlight = true;
      nextDelay = null;
      try {
        const result = await backupService.getRestore(id, controller.signal);

        if (controller.signal.aborted) return;

        setDetail(result);
        setError("");
        setRetrying(false);

        // Notifikasi hanya saat status berubah
        // dari proses aktif ke berhasil.

        if (
          result.status === "success" &&
          (previousStatus === "pending" || previousStatus === "processing")
        ) {
          showToast("Pemulihan data berhasil dilakukan!", "success");
        }

        previousStatus = result.status;

        // Tetap polling apabila rollback
        // masih sedang diproses.

        if (isRestoreActive(result)) {
          scheduleNext();
        }
      } catch (error) {
        if (controller.signal.aborted) return;

        // Retry otomatis saat HTTP 503.

        if (isServiceUnavailable(error)) {
          setRetrying(true);
          scheduleNext(RETRY_INTERVAL);
          return;
        }

        setRetrying(false);

        setError(error instanceof Error ? error.message : "Gagal memuat detail pemulihan.");
      } finally {
        inFlight = false;
        if (!controller.signal.aborted) {
          setLoading(false);
          if (nextDelay !== null && !document.hidden) {
            timer = window.setTimeout(() => void loadDetail(), nextDelay);
          }
        }
      }
    }

    void loadDetail();

    const handleVisibility = () => {
      clearTimer();
      if (!document.hidden) void loadDetail();
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      controller.abort();
      clearTimer();
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [id, refresh, showToast]);

  // ========================================
  // RETRY
  // ========================================

  const handleRetry = () => {
    setLoading(true);
    setError("");
    setRetrying(false);
    setRefresh((previous) => previous + 1);
  };

  // ========================================
  // RENDER
  // ========================================

  return (
    <div className="min-w-0 space-y-5">
      {/* BACK BUTTON */}

      <button
        type="button"
        onClick={onBack}
        className="
          mb-5 flex items-center gap-2
          text-sm font-medium
          text-text-title
          transition-colors
          hover:text-primary-600
        "
      >
        <IconArrowLeft size={19} strokeWidth={1.7} />
        Detail Pemulihan
      </button>

      {/* INITIAL LOADING */}

      {loading && !detail && (
        <div className="rounded-lg bg-table-card">
          <LoadingState />
        </div>
      )}

      {/* MAINTENANCE MODE */}

      {retrying && (
        <div
          role="status"
          className="
            flex items-center gap-3
            rounded-lg border border-amber-200
            bg-amber-50 p-4
            dark:border-amber-800
            dark:bg-amber-950/40
          "
        >
          <IconRefresh
            size={20}
            className="
              shrink-0 text-amber-600
              motion-safe:animate-spin
            "
          />

          <div className="space-y-1">
            <p className="text-sm font-medium text-amber-700 dark:text-amber-400">
              Layanan sedang tidak tersedia
            </p>

            <p className="text-xs text-text-secondary">
              Status pemulihan akan dimuat kembali secara otomatis.
            </p>
          </div>
        </div>
      )}

      {/* ERROR */}

      {error && (
        <div className="rounded-lg bg-table-card">
          <ErrorState message={error} onRetry={handleRetry} />
        </div>
      )}

      {/* EXISTING DETAIL */}

      {detail && <RestoreDetail detail={detail} />}
    </div>
  );
}

// ==========================================
// RESTORE HISTORY TABLE
// ==========================================

function RestoreHistoryTable({
  items,
  onOpenDetail,
}: {
  items: RestoreRecord[];
  onOpenDetail: (id: number) => void;
}) {
  return (
    <Table className="w-full min-w-240 table-fixed">
      {/* TABLE HEADER */}

      <Table.Thead>
        <tr>
          <Table.Th className="w-[27%]">Nama File Back Up</Table.Th>

          <Table.Th className="w-[20%]">Waktu Pemulihan</Table.Th>

          <Table.Th className="w-[19%]">Dilakukan Oleh</Table.Th>

          <Table.Th className="w-[17%]">Status Pemulihan</Table.Th>

          <Table.Th className="w-[17%]">Status Rollback</Table.Th>
        </tr>
      </Table.Thead>

      {/* TABLE BODY */}

      <Table.Tbody>
        {items.length === 0 ? (
          <Table.Empty
            colSpan={5}
            message="Tidak ada data pemulihan"
            description="Data pemulihan yang kamu cari tidak ditemukan."
          >
            <IconDatabaseOff size={42} className="text-slate-400" />
          </Table.Empty>
        ) : (
          items.map((item) => (
            <tr
              key={item.id}
              onClick={() => onOpenDetail(item.id)}
              className="
                group cursor-pointer
                transition-colors duration-150
                hover:bg-slate-50
                focus-within:bg-slate-50
                dark:hover:bg-slate-800/50
                dark:focus-within:bg-slate-800/50
              "
            >
              {/* NAMA FILE BACKUP */}

              <Table.Td className="min-w-0">
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    onOpenDetail(item.id);
                  }}
                  aria-label={`Lihat detail pemulihan ${getFileName(item)}`}
                  className="
                    w-full wrap-break-word
                    text-left font-normal
                    leading-relaxed
                    text-text-secondary
                    transition-colors
                    group-hover:text-primary-600
                  "
                >
                  {getFileName(item)}
                </button>
              </Table.Td>

              {/* WAKTU PEMULIHAN */}

              <Table.Td className="whitespace-nowrap">
                {formatDate(item.started_at ?? item.created_at)}
              </Table.Td>

              {/* DILAKUKAN OLEH */}

              <Table.Td className="wrap-break-word">{item.performed_by?.name ?? "-"}</Table.Td>

              {/* STATUS PEMULIHAN */}

              <Table.Td>
                <BackupStatusBadge status={item.status} mode="restore" />
              </Table.Td>

              {/* STATUS ROLLBACK */}
              <Table.Td>
                {item.rollback_status ? (
                  <BackupStatusBadge status={item.rollback_status} mode="rollback" />
                ) : (
                  <span className="text-text-secondary">-</span>
                )}
              </Table.Td>
            </tr>
          ))
        )}
      </Table.Tbody>
    </Table>
  );
}

// ==========================================
// HISTORY CONTENT
// ==========================================

function RestoreHistoryContent({ onOpenDetail }: { onOpenDetail: (id: number) => void }) {
  const [filters, setFilters] = useState<FilterState>(initialFilters);

  const [page, setPage] = useState(1);

  const [items, setItems] = useState<RestoreRecord[]>([]);

  const [meta, setMeta] = useState<ApiMeta | null>(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [retrying, setRetrying] = useState(false);

  const [refresh, setRefresh] = useState(0);

  const [showMobileFilter, setShowMobileFilter] = useState(false);

  const [sourceOptions, setSourceOptions] = useState<SourceOption[]>([
    {
      label: "Back Up Sumber",
      value: "all",
    },
  ]);

  // ========================================
  // FETCH HISTORY
  // ========================================

  useEffect(() => {
    const controller = new AbortController();

    let timer: number | undefined;

    let inFlight = false;
    let nextDelay: number | null = null;

    const clearTimer = () => {
      if (timer !== undefined) window.clearTimeout(timer);
      timer = undefined;
    };

    const scheduleNext = (delay = POLLING_INTERVAL) => {
      nextDelay = delay;
    };

    async function loadHistories() {
      if (controller.signal.aborted || inFlight) return;
      clearTimer();
      inFlight = true;
      nextDelay = null;
      try {
        const result = await backupService.getRestores(
          page,
          {
            status: filters.status,
            backupHistoryId: filters.backupHistoryId,
            startDate: filters.startDate,
            endDate: filters.endDate,
          },
          controller.signal,
        );

        if (controller.signal.aborted) return;

        setItems(result.data);
        setMeta(result.meta);
        setError("");
        setRetrying(false);

        // Menambahkan pilihan sumber backup
        // berdasarkan data yang diterima.

        setSourceOptions((previous) => {
          const options = new Map(previous.map((option) => [option.value, option]));

          result.data.forEach((item) => {
            const value = String(item.backup_history_id);

            options.set(value, {
              value,
              label: getFileName(item),
            });
          });

          return Array.from(options.values());
        });

        // Polling histori apabila ada
        // pemulihan atau rollback aktif.

        if (result.data.some(isRestoreActive)) {
          scheduleNext();
        }
      } catch (error) {
        if (controller.signal.aborted) return;

        if (isServiceUnavailable(error)) {
          setRetrying(true);
          scheduleNext(RETRY_INTERVAL);
          return;
        }

        setRetrying(false);

        setError(error instanceof Error ? error.message : "Gagal memuat histori pemulihan.");
      } finally {
        inFlight = false;
        if (!controller.signal.aborted) {
          setLoading(false);
          if (nextDelay !== null && !document.hidden) {
            timer = window.setTimeout(() => void loadHistories(), nextDelay);
          }
        }
      }
    }

    void loadHistories();

    const handleVisibility = () => {
      clearTimer();
      if (!document.hidden) void loadHistories();
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      controller.abort();
      clearTimer();
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [page, filters.status, filters.backupHistoryId, filters.startDate, filters.endDate, refresh]);

  // ========================================
  // SEARCH
  // ========================================

  const filteredItems = useMemo(() => {
    const keyword = filters.search.trim().toLowerCase();

    return items.filter((item) => {
      return (
        getFileName(item).toLowerCase().includes(keyword) ||
        (item.performed_by?.name ?? "").toLowerCase().includes(keyword)
      );
    });
  }, [items, filters.search]);

  // ========================================
  // FILTER HANDLERS
  // ========================================

  const handleSearchChange = (value: string) => {
    setFilters((previous) => ({
      ...previous,
      search: value,
    }));
  };

  const handleFilterChange = (next: RestoreFilters) => {
    if (next.startDate && next.endDate && next.startDate > next.endDate) return;
    if (
      next.status !== filters.status ||
      next.backupHistoryId !== filters.backupHistoryId ||
      next.startDate !== filters.startDate ||
      next.endDate !== filters.endDate
    ) {
      setLoading(true);
      setError("");
      setRetrying(false);
      setPage(1);
    }
    setFilters(next);
  };

  // ========================================
  // PAGINATION
  // ========================================

  const handlePageChange = (nextPage: number) => {
    if (nextPage < 1 || nextPage > (meta?.last_page ?? 1) || nextPage === page) {
      return;
    }

    setLoading(true);
    setError("");
    setRetrying(false);
    setPage(nextPage);
  };

  // ========================================
  // RETRY
  // ========================================

  const handleRetry = () => {
    setLoading(true);
    setError("");
    setRetrying(false);
    setRefresh((previous) => previous + 1);
  };

  // ========================================
  // RENDER
  // ========================================

  const maintenanceNotice = (
    <>
      {/* MAINTENANCE NOTICE */}

      {retrying && (
        <div
          role="status"
          className="
            mb-4 flex items-center gap-2
            rounded-lg border border-amber-200
            bg-amber-50 p-3
            text-xs text-amber-700
            dark:border-amber-800
            dark:bg-amber-950/40
            dark:text-amber-400
          "
        >
          <IconRefresh
            size={17}
            className="
              shrink-0
              motion-safe:animate-spin
            "
          />
          Layanan sedang tidak tersedia. Histori akan dimuat kembali otomatis.
        </div>
      )}
    </>
  );

  const renderContent = (mobile: boolean) => {
    if (loading) return <LoadingState />;
    if (error) return <ErrorState message={error} onRetry={handleRetry} />;
    if (retrying && items.length === 0)
      return <LoadingState message="Menunggu layanan kembali aktif..." />;
    return (
      <>
        {mobile ? (
          <RestoreMobileList items={filteredItems} onOpenDetail={onOpenDetail} />
        ) : (
          <div className="overflow-x-auto">
            <RestoreHistoryTable items={filteredItems} onOpenDetail={onOpenDetail} />
          </div>
        )}
        {meta && (!mobile || meta.total > 0) && (
          <div
            className={
              mobile
                ? "rounded-lg border border-med-border bg-table-card"
                : "rounded-b-md border-t border-[#e2e7f0] dark:border-slate-700"
            }
          >
            <BackupTablePagination meta={meta} onPageChange={handlePageChange} />
          </div>
        )}
      </>
    );
  };

  return (
    <section className="restore-enter">
      <div className="space-y-3 md:hidden">
        <div className="flex items-center gap-2 rounded-lg bg-table-card p-3">
          <div className="min-w-0 flex-1">
            <Search
              value={filters.search}
              onChange={handleSearchChange}
              placeholder="Cari data..."
            />
          </div>
          <button
            type="button"
            onClick={() => setShowMobileFilter(true)}
            aria-label="Buka filter pemulihan"
            aria-haspopup="dialog"
            aria-expanded={showMobileFilter}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-med-border bg-[#edf2fc] text-text-secondary transition-colors duration-200 hover:bg-blue-100 dark:bg-slate-800 dark:hover:bg-slate-700"
          >
            <IconFilter size={18} strokeWidth={1.7} />
          </button>
        </div>
        {maintenanceNotice}
        {renderContent(true)}
      </div>
      <div className="hidden min-w-0 rounded-lg bg-white p-4 dark:bg-slate-900 md:block lg:p-5">
        <div className="mb-4 min-w-0">
          <RestoreFilter
            filters={filters}
            sourceOptions={sourceOptions}
            onChange={handleFilterChange}
          />
        </div>
        {maintenanceNotice}
        <div className="relative min-w-0 rounded-md border border-[#e2e7f0] bg-white dark:border-slate-700 dark:bg-slate-900">
          {renderContent(false)}
        </div>
      </div>
      <RestoreFilterMobile
        show={showMobileFilter}
        filters={filters}
        sourceOptions={sourceOptions}
        onClose={() => setShowMobileFilter(false)}
        onApply={handleFilterChange}
      />
    </section>
  );
}

// ==========================================
// MAIN RESTORE HISTORY
// ==========================================

export default function RestoreHistory() {
  const [params, setParams] = useSearchParams();

  const id = params.get("restoreId");

  // ========================================
  // NAVIGATION
  // ========================================

  const navigate = (restoreId?: number) => {
    const next = new URLSearchParams(params);

    next.set("tab", "restore");

    if (restoreId !== undefined) {
      next.set("restoreId", String(restoreId));
    } else {
      next.delete("restoreId");
    }

    setParams(next);
  };

  // ========================================
  // RENDER
  // ========================================

  return (
    <>
      <style>{animations}</style>

      {id ? (
        <RestoreDetailPage key={id} id={id} onBack={() => navigate()} />
      ) : (
        <RestoreHistoryContent onOpenDetail={navigate} />
      )}
    </>
  );
}
