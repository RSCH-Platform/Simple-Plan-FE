import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";

import { IconRefresh, IconFilter } from "@tabler/icons-react";

import Button from "@/components/ui/ui-template/Button";
import Search from "@/components/ui/ui-template/Search";
import { useToast } from "@/components/ui/ui-template/UseToast";

import BackupTablePagination from "../components/BackupTablePagination";
import BackupFilter from "../components/BackupFilter";
import BackupFilterMobile from "../components/BackupFilterMobile";
import BackupMobileList from "../components/BackupMobileList";
import BackupTable from "../components/BackupTable";
import BackupScheduleModal from "../components/BackupScheduleModal";
import BackupConfirmModal from "../components/BackupConfirmModal";
import BackupDeleteModal from "../components/BackupDeleteModal";
import BackupRestoreModal from "../components/BackupRestoreModal";

import RestoreHistory from "../components/RestoreHistory";

import { backupService } from "../services/backupService";

import type { ApiMeta } from "@/types/api";

import type { Backup, BackupFilters, BackupSchedule } from "../types/backup.types";

// ==========================================
// CONSTANTS
// ==========================================

const ITEMS_PER_PAGE = 10;

type BackupTab = "backup" | "restore";

const initialFilters: BackupFilters = {
  search: "",
  type: "all",
  status: "all",
  startDate: "",
  endDate: "",
};

const initialSchedule: BackupSchedule = {
  enabled: true,
  frequency: "daily",
  time: "02:00",
  dayOfWeek: 1,
  dayOfMonth: 1,
};

// ==========================================
// PAGE ANIMATION
// ==========================================

const pageAnimations = `
  @keyframes backup-content-enter {
    from {
      opacity: 0;
      transform: translateY(5px);
    }

    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  .backup-content-enter {
    animation: backup-content-enter
      0.3s ease-out both;
  }

  @media (prefers-reduced-motion: reduce) {
    .backup-content-enter {
      animation: none;
    }
  }
`;

// ==========================================
// ERROR HELPERS
// ==========================================

const getErrorStatus = (error: unknown): number | undefined => {
  if (typeof error !== "object" || error === null) {
    return undefined;
  }

  const value = error as {
    status?: number;
    response?: {
      status?: number;
    };
  };

  return value.response?.status ?? value.status;
};

// ==========================================
// MAIN PAGE
// ==========================================

export default function BackupDataPage() {
  const { showToast } = useToast();

  // ==========================================
  // NAVIGATION
  // ==========================================

  const [searchParams, setSearchParams] = useSearchParams();

  const activeTab: BackupTab = searchParams.get("tab") === "restore" ? "restore" : "backup";

  const isRestoreDetail = activeTab === "restore" && searchParams.has("restoreId");

  // ==========================================
  // DATA
  // ==========================================

  const [backups, setBackups] = useState<Backup[]>([]);

  const [filters, setFilters] = useState<BackupFilters>(initialFilters);

  const [page, setPage] = useState(1);

  const [refresh, setRefresh] = useState(0);

  const [scheduleReady, setScheduleReady] = useState(false);

  const [paginationMeta, setPaginationMeta] = useState<ApiMeta>({
    current_page: 1,
    last_page: 1,
    per_page: ITEMS_PER_PAGE,
    total: 0,
    from: null,
    to: null,
    path: "/backups",
    links: [],
  });

  // ==========================================
  // SCHEDULE
  // ==========================================

  const [schedule, setSchedule] = useState<BackupSchedule>(initialSchedule);

  const scheduleButtonRef = useRef<HTMLDivElement>(null);

  // ==========================================
  // LOADING
  // ==========================================

  const [isLoading, setIsLoading] = useState(true);

  const [isBackingUp, setIsBackingUp] = useState(false);

  const [isDeleting, setIsDeleting] = useState(false);

  const operationRef = useRef<"backup" | "delete" | "restore" | null>(null);

  // ==========================================
  // MODALS
  // ==========================================

  const [showScheduleModal, setShowScheduleModal] = useState(false);

  const [showBackupModal, setShowBackupModal] = useState(false);

  const [showMobileFilter, setShowMobileFilter] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Backup | null>(null);

  const [restoreTarget, setRestoreTarget] = useState<Backup | null>(null);

  const [isRestoring, setIsRestoring] = useState(false);

  // ==========================================
  // FETCH BACKUPS
  // ==========================================

  useEffect(() => {
    if (activeTab !== "backup" || isRestoring) return;
    const controller = new AbortController();

    let active = true;
    let loading = false;

    const loadData = async (silent = false) => {
      if (loading) return;

      loading = true;

      try {
        const result = await backupService.getBackups(
          page,
          ITEMS_PER_PAGE,
          {
            search: "",
            type: filters.type,
            status: filters.status,
            startDate: filters.startDate,
            endDate: filters.endDate,
          },
          controller.signal,
        );

        if (!active) return;

        if (page > result.meta.last_page) {
          const nextPage = Math.max(1, result.meta.last_page);

          if (nextPage !== page) {
            setPage(nextPage);
            return;
          }
        }

        setBackups(result.backups);

        setPaginationMeta(result.meta);
      } catch (error) {
        if (active && !silent) {
          setBackups([]);

          showToast(error instanceof Error ? error.message : "Gagal memuat data back up!", "error");
        }
      } finally {
        loading = false;

        if (active && !silent) {
          setIsLoading(false);
        }
      }
    };

    void loadData();

    // Refresh status backup setiap 10 detik.

    const interval = window.setInterval(() => {
      void loadData(true);
    }, 10000);

    return () => {
      active = false;

      controller.abort();

      window.clearInterval(interval);
    };
  }, [
    activeTab,
    isRestoring,
    page,
    filters.type,
    filters.status,
    filters.startDate,
    filters.endDate,
    refresh,
    showToast,
  ]);

  // ==========================================
  // FETCH SCHEDULE
  // ==========================================

  useEffect(() => {
    if (activeTab !== "backup" || isRestoring) return;
    let active = true;

    void backupService
      .getSchedule()
      .then((data) => {
        if (active) {
          setSchedule(data);

          setScheduleReady(true);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          showToast(
            error instanceof Error ? error.message : "Gagal memuat jadwal back up!",
            "error",
          );
        }
      });

    return () => {
      active = false;
    };
  }, [showToast, activeTab, isRestoring]);

  // ==========================================
  // SEARCH DATA
  // Pencarian pada halaman yang sedang dimuat
  // ==========================================

  const paginatedBackups = useMemo(() => {
    const search = filters.search.trim().toLowerCase();

    return backups.filter(
      (backup) =>
        backup.fileName.toLowerCase().includes(search) ||
        backup.performedBy.toLowerCase().includes(search),
    );
  }, [backups, filters.search]);

  const total = paginationMeta.total;

  const lastPage = paginationMeta.last_page;

  // ==========================================
  // BACKUP STATUS
  // ==========================================

  const hasRunningBackup = backups.some(
    (backup) => backup.status === "pending" || backup.status === "processing",
  );

  const isBackupDisabled = isBackingUp || isDeleting || isRestoring || hasRunningBackup;

  // ==========================================
  // FILTER HANDLERS
  // ==========================================

  const handleFilterChange = (nextFilters: BackupFilters) => {
    const hasChanged =
      nextFilters.type !== filters.type ||
      nextFilters.status !== filters.status ||
      nextFilters.startDate !== filters.startDate ||
      nextFilters.endDate !== filters.endDate;

    if (hasChanged) {
      setIsLoading(true);
      setPage(1);
    }

    setFilters(nextFilters);
  };

  // ==========================================
  // SEARCH HANDLER
  // ==========================================

  const handleSearchChange = (value: string) => {
    setFilters((previous) => ({
      ...previous,
      search: value,
    }));
  };

  // ==========================================
  // PAGINATION HANDLER
  // ==========================================

  const handlePageChange = (nextPage: number) => {
    if (nextPage < 1 || nextPage > lastPage || nextPage === page) {
      return;
    }

    setIsLoading(true);

    setPage(nextPage);
  };

  // ==========================================
  // TAB HANDLER
  // ==========================================

  const handleTabChange = (tab: BackupTab) => {
    const next = new URLSearchParams(searchParams);

    next.set("tab", tab);

    // Hapus ID detail ketika berpindah tab.

    next.delete("restoreId");

    setSearchParams(next);

    setShowScheduleModal(false);

    setShowMobileFilter(false);
  };

  // ==========================================
  // BACKUP MANUAL
  // ==========================================

  const handleCreateBackup = async () => {
    if (operationRef.current !== null) {
      setShowBackupModal(false);

      showToast("Masih ada proses back up, penghapusan, atau pemulihan yang berjalan", "warning");

      return;
    }

    operationRef.current = "backup";

    try {
      setIsBackingUp(true);

      setShowBackupModal(false);

      await backupService.createBackup();

      showToast("Back up masuk antrean. Status akan diperbarui otomatis.", "success");

      setIsLoading(true);

      setPage(1);

      setRefresh((value) => value + 1);
    } catch (error) {
      console.error("Gagal backup:", error);

      if (getErrorStatus(error) === 409) {
        showToast("Masih ada proses back up, penghapusan, atau pemulihan yang berjalan", "warning");
      } else {
        showToast(
          error instanceof Error ? error.message : "Back up gagal, silahkan coba kembali!",
          "error",
        );
      }
    } finally {
      operationRef.current = null;

      setIsBackingUp(false);
    }
  };

  // ==========================================
  // RESTORE
  // ==========================================

  const handleRestore = (backup: Backup) => {
    if (backup.status !== "success" || backup.fileAvailable === false) {
      showToast("File back up tidak tersedia untuk dipulihkan.", "warning");
      return;
    }

    if (operationRef.current !== null || hasRunningBackup) {
      showToast("Masih ada operasi back up atau pemulihan yang berjalan.", "warning");
      return;
    }

    setRestoreTarget(backup);
  };

  // ==========================================
  // CONFIRM RESTORE
  // ==========================================

  const handleConfirmRestore = async (confirmation: string) => {
    if (confirmation !== "PULIHKAN") return;

    if (!restoreTarget || operationRef.current !== null) return;

    const latestBackup = backups.find((item) => item.id === restoreTarget.id);

    // VALIDASI FILE BACKUP

    if (
      !latestBackup ||
      latestBackup.status !== "success" ||
      latestBackup.fileAvailable === false
    ) {
      showToast("File back up tidak tersedia untuk dipulihkan.", "warning");

      return;
    }

    // VALIDASI OPERASI AKTIF

    if (hasRunningBackup) {
      showToast("Masih ada proses back up yang berjalan.", "warning");

      return;
    }

    // SIMPAN ID SEBELUM MODAL DITUTUP

    const backupId = restoreTarget.id;

    // LOCK OPERATION

    operationRef.current = "restore";

    // TUTUP MODAL TANPA MENUNGGU RESPONSE API

    setRestoreTarget(null);
    setIsRestoring(true);

    try {
      // KIRIM PERINTAH PEMULIHAN

      const result = await backupService.createRestore(backupId, confirmation);

      showToast("Permintaan pemulihan berhasil dikirim.", "success");

      // NAVIGASI KE DETAIL PEMULIHAN

      setSearchParams((previous) => {
        const next = new URLSearchParams(previous);

        next.set("tab", "restore");

        if (result.id !== null) {
          next.set("restoreId", String(result.id));
        } else {
          next.delete("restoreId");
        }

        return next;
      });

      if (result.id === null) {
        showToast("ID pemulihan belum tersedia. Silakan pantau histori pemulihan.", "warning");
      }

      setRefresh((value) => value + 1);
    } catch (error) {
      console.error("Gagal memulai pemulihan:", error);

      const status = getErrorStatus(error);

      if (status === 409) {
        showToast(
          "Masih ada operasi aktif atau kondisi sistem belum aman untuk pemulihan.",
          "warning",
        );
      } else if (status === 403) {
        showToast("Anda tidak memiliki izin untuk melakukan pemulihan.", "error");
      } else if (status === 404) {
        showToast("File back up tidak ditemukan.", "error");
      } else {
        showToast(
          error instanceof Error ? error.message : "Gagal mengirim permintaan pemulihan.",
          "error",
        );
      }
    } finally {
      operationRef.current = null;
      setIsRestoring(false);
    }
  };

  // ==========================================
  // DOWNLOAD
  // ==========================================

  const handleDownload = async (backup: Backup) => {
    try {
      await backupService.downloadBackup(backup.id, backup.fileName);
    } catch (error) {
      console.error("Gagal download:", error);

      if (getErrorStatus(error) === 404) {
        showToast("File back up tidak ditemukan", "error");
      } else {
        showToast(
          error instanceof Error ? error.message : "Gagal mengunduh file back up!",
          "error",
        );
      }
    }
  };

  // ==========================================
  // DELETE
  // ==========================================

  const handleDelete = async () => {
    if (!deleteTarget) return;

    if (operationRef.current !== null) {
      setDeleteTarget(null);

      showToast("Masih ada proses back up, penghapusan, atau pemulihan yang berjalan", "warning");

      return;
    }

    operationRef.current = "delete";

    try {
      setIsDeleting(true);

      await backupService.deleteBackup(deleteTarget.id);

      setBackups((previous) =>
        previous.map((backup) =>
          backup.id === deleteTarget.id
            ? {
                ...backup,
                fileAvailable: false,
              }
            : backup,
        ),
      );

      setRefresh((value) => value + 1);

      showToast("File back up berhasil dihapus!", "success");

      setDeleteTarget(null);
    } catch (error) {
      console.error("Gagal menghapus:", error);

      if (getErrorStatus(error) === 404) {
        showToast("File back up tidak ditemukan", "error");
      } else {
        showToast(
          error instanceof Error ? error.message : "Data gagal dihapus, silahkan coba kembali!",
          "error",
        );
      }

      setDeleteTarget(null);
    } finally {
      operationRef.current = null;

      setIsDeleting(false);
    }
  };

  // ==========================================
  // SAVE SCHEDULE
  // ==========================================

  const handleSaveSchedule = async (nextSchedule: BackupSchedule) => {
    try {
      await backupService.saveSchedule(nextSchedule);

      setSchedule(nextSchedule);

      showToast("Jadwal backup otomatis berhasil disimpan!", "success");
    } catch (error) {
      console.error("Gagal menyimpan jadwal:", error);

      showToast("Gagal menyimpan jadwal back up!", "error");

      throw error;
    }
  };

  // ==========================================
  // TAB STYLE
  // ==========================================

  const getTabClassName = (tab: BackupTab) => `
    relative shrink-0
    whitespace-nowrap
    border-b-2 pb-1.5
    text-xs sm:text-sm
    transition-colors duration-200
    ${
      activeTab === tab
        ? `
          border-[#0b4ca5]
          font-semibold
          text-[#0b4ca5]
          dark:border-blue-400
          dark:text-blue-400
        `
        : `
          border-transparent
          font-normal
          text-slate-500
          hover:text-[#0b4ca5]
          dark:text-slate-400
          dark:hover:text-blue-400
        `
    }
  `;

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <main
      className="
        min-h-full min-w-0
        bg-[#f5f7fc]
        px-3 py-4
        dark:bg-slate-950
        sm:px-5
        md:px-6 md:py-5
      "
    >
      <style>{pageAnimations}</style>

      <div className="mx-auto w-full max-w-400">
        {/* ======================================
            PAGE HEADER & NAVIGATION

            Disembunyikan ketika pengguna
            membuka detail pemulihan.
        ====================================== */}

        {!isRestoreDetail && (
          <>
            {/* ==================================
                PAGE HEADER
            ================================== */}

            <header
              className="
                mb-4 flex flex-wrap
                items-center justify-between
                gap-x-3 gap-y-3
              "
            >
              {/* PAGE TITLE */}

              <h1
                className="
                  text-base font-medium
                  tracking-tight text-text-title
                  sm:text-lg
                "
              >
                Back Up Data
              </h1>

              {/* ACTION BUTTONS */}

              <div
                className="
                  flex shrink-0
                  items-center gap-2
                "
              >
                {/* ATUR JADWAL */}

                <div ref={scheduleButtonRef}>
                  <Button
                    label="Atur Jadwal"
                    disabled={!scheduleReady}
                    variant="secondary"
                    size="sm"
                    onClick={() => setShowScheduleModal((previous) => !previous)}
                    aria-expanded={showScheduleModal}
                    aria-haspopup="dialog"
                    className="
                      h-8 min-w-22.5
                      rounded-md
                      border border-[#0b4ca5]
                      bg-transparent
                      px-3
                      text-[11px] font-medium
                      text-[#0b4ca5]
                      shadow-none
                      transition-colors duration-200
                      hover:bg-blue-50
                      dark:border-blue-400
                      dark:text-blue-400
                      dark:hover:bg-blue-950
                      sm:min-w-27.5
                      sm:px-4 sm:text-xs
                    "
                  />
                </div>

                {/* BACK UP */}

                <Button
                  label={isBackingUp ? "Memproses..." : "Back Up"}
                  disabled={isBackupDisabled}
                  size="sm"
                  onClick={() => setShowBackupModal(true)}
                  className="
                    h-8 min-w-22.5
                    rounded-md
                    border border-[#0b4ca5]
                    bg-[#0b4ca5]
                    px-3
                    text-[11px] font-medium
                    text-white
                    shadow-none
                    transition-colors duration-200
                    hover:bg-[#083b80]
                    disabled:cursor-not-allowed
                    disabled:opacity-50
                    sm:min-w-27.5
                    sm:px-4 sm:text-xs
                  "
                />
              </div>
            </header>

            {/* ==================================
                NAVIGATION TABS
            ================================== */}

            <nav
              aria-label="Navigasi histori backup"
              className="
                mb-4 flex items-center
                gap-5 overflow-x-auto
                sm:gap-7
              "
            >
              {isRestoring && (
                <div
                  role="status"
                  className="
                    mb-4 flex items-center gap-3
                    rounded-lg border border-med-border
                    bg-table-card px-4 py-3
                    text-sm text-text-secondary
                  "
                >
                  <IconRefresh
                    size={18}
                    strokeWidth={1.7}
                    className="shrink-0 animate-spin text-primary-600"
                  />
                  Mengirim permintaan pemulihan...
                </div>
              )}

              {/* HISTORI BACK UP */}

              <button
                type="button"
                aria-current={activeTab === "backup" ? "page" : undefined}
                onClick={() => handleTabChange("backup")}
                className={getTabClassName("backup")}
              >
                Histori Back Up
              </button>

              {/* HISTORI PEMULIHAN */}

              <button
                type="button"
                aria-current={activeTab === "restore" ? "page" : undefined}
                onClick={() => handleTabChange("restore")}
                className={getTabClassName("restore")}
              >
                Histori Pemulihan
              </button>
            </nav>
          </>
        )}

        {/* ======================================
            HISTORI BACK UP
        ====================================== */}

        {activeTab === "backup" && (
          <section key="backup-history" className="backup-content-enter">
            {/* ==================================
                MOBILE CONTENT
            ================================== */}

            <div className="space-y-3 md:hidden">
              {/* MOBILE SEARCH & FILTER */}

              <div
                className="
                  flex items-center gap-2
                  rounded-lg bg-table-card p-3
                "
              >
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
                  aria-label="Buka filter backup"
                  aria-haspopup="dialog"
                  aria-expanded={showMobileFilter}
                  className="
                    flex h-10 w-10 shrink-0
                    items-center justify-center
                    rounded-md
                    border border-med-border
                    bg-[#edf2fc]
                    text-text-secondary
                    transition-colors duration-200
                    hover:bg-blue-100
                    dark:bg-slate-800
                    dark:hover:bg-slate-700
                  "
                >
                  <IconFilter size={18} strokeWidth={1.7} />
                </button>
              </div>

              {/* MOBILE BACKUP LIST */}

              {isLoading ? (
                <div
                  className="
                    flex min-h-40
                    items-center justify-center
                    gap-2 rounded-lg
                    bg-table-card
                    text-xs text-text-secondary
                  "
                >
                  <IconRefresh size={18} className="animate-spin" />
                  Memuat data backup...
                </div>
              ) : (
                <>
                  <BackupMobileList
                    backups={paginatedBackups}
                    onDownload={handleDownload}
                    onDelete={setDeleteTarget}
                    onRestore={handleRestore}
                  />

                  {total > 0 && (
                    <div
                      className="
                        rounded-lg
                        border border-med-border
                        bg-table-card
                      "
                    >
                      <BackupTablePagination
                        meta={paginationMeta}
                        onPageChange={handlePageChange}
                      />
                    </div>
                  )}
                </>
              )}
            </div>

            {/* ==================================
                DESKTOP CONTENT
            ================================== */}

            <div
              className="
                hidden min-w-0
                rounded-lg bg-white
                p-4
                dark:bg-slate-900
                md:block
                lg:p-5
              "
            >
              {/* DESKTOP FILTER */}

              <div className="mb-4 min-w-0">
                <BackupFilter filters={filters} onChange={handleFilterChange} />
              </div>

              {/* ==================================
                  TABLE CONTAINER
              ================================== */}

              <div
                className="
                  relative min-w-0
                  rounded-md
                  border border-[#e2e7f0]
                  bg-white
                  dark:border-slate-700
                  dark:bg-slate-900
                "
              >
                {isLoading ? (
                  <div
                    className="
                      flex min-h-64
                      items-center justify-center
                      gap-2
                      text-xs text-text-secondary
                    "
                  >
                    <IconRefresh
                      size={18}
                      strokeWidth={1.7}
                      className="
                        animate-spin
                        text-[#0b4ca5]
                        dark:text-blue-400
                      "
                    />
                    Memuat data backup...
                  </div>
                ) : (
                  <>
                    {/* BACKUP TABLE */}

                    <BackupTable
                      backups={paginatedBackups}
                      onDownload={handleDownload}
                      onDelete={setDeleteTarget}
                      onRestore={handleRestore}
                    />

                    {/* TABLE PAGINATION */}

                    <div
                      className="
                        rounded-b-md
                        border-t border-[#e2e7f0]
                        dark:border-slate-700
                      "
                    >
                      <BackupTablePagination
                        meta={paginationMeta}
                        onPageChange={handlePageChange}
                      />
                    </div>
                  </>
                )}
              </div>
            </div>
          </section>
        )}

        {/* ======================================
            HISTORI PEMULIHAN & DETAIL PEMULIHAN

            RestoreHistory menangani:
            - Filter dan pencarian
            - Tabel histori pemulihan
            - Pagination
            - Navigasi detail
            - Informasi pemulihan
            - Tahapan pemulihan
            - Informasi kegagalan
        ====================================== */}

        {activeTab === "restore" && <RestoreHistory />}
      </div>

      {/* ======================================
          MOBILE FILTER MODAL
      ====================================== */}

      <BackupFilterMobile
        show={showMobileFilter && activeTab === "backup"}
        filters={filters}
        onClose={() => setShowMobileFilter(false)}
        onApply={handleFilterChange}
      />

      {/* ======================================
          SCHEDULE POPOVER
      ====================================== */}

      <BackupScheduleModal
        show={showScheduleModal && !isRestoreDetail}
        schedule={schedule}
        anchorRef={scheduleButtonRef}
        onClose={() => setShowScheduleModal(false)}
        onSave={handleSaveSchedule}
      />

      {/* ======================================
          BACKUP CONFIRMATION
      ====================================== */}

      <BackupConfirmModal
        show={showBackupModal && !isRestoreDetail}
        onClose={() => setShowBackupModal(false)}
        onConfirm={handleCreateBackup}
        isLoading={isBackingUp}
      />

      {/* ======================================
          DELETE CONFIRMATION
      ====================================== */}

      <BackupDeleteModal
        show={deleteTarget !== null}
        backup={deleteTarget}
        onClose={() => {
          if (!isDeleting) {
            setDeleteTarget(null);
          }
        }}
        onConfirm={handleDelete}
        isLoading={isDeleting}
      />
      {/* RESTORE CONFIRMATION */}
      <BackupRestoreModal
        show={restoreTarget !== null}
        backup={restoreTarget}
        onClose={() => {
          if (!isRestoring) setRestoreTarget(null);
        }}
        onConfirm={handleConfirmRestore}
        isLoading={isRestoring}
      />
    </main>
  );
}
