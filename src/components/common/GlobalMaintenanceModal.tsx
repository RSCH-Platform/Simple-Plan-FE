import { useSyncExternalStore } from "react";

import { useLocation } from "react-router-dom";

import { DialogTitle } from "@headlessui/react";

import { IconServer, IconRefresh } from "@tabler/icons-react";

import Modal from "@/components/ui/ui-template/Modal";
import Button from "@/components/ui/ui-template/Button";

import { useAuth } from "@/features/auth-login/context/AuthContext";

import { getMaintenanceState, subscribeMaintenance } from "@/utils/maintenanceEvents";

// ==========================================
// GLOBAL MAINTENANCE MODAL
// ==========================================

export default function GlobalMaintenanceModal() {
  const location = useLocation();
  const { user } = useAuth();

  // ==========================================
  // MAINTENANCE STATE
  // ==========================================

  const isMaintenance = useSyncExternalStore(
    subscribeMaintenance,
    getMaintenanceState,
    getMaintenanceState,
  );

  // ==========================================
  // ROUTE EXCEPTIONS
  // ==========================================

  const params = new URLSearchParams(location.search);

  const isSuperAdmin = user?.role === "super-admin";

  const isLoginPage = location.pathname === "/login";

  const isRestoreDetail =
    location.pathname === "/back-up-data" &&
    params.get("tab") === "restore" &&
    Boolean(params.get("restoreId"));

  // Jangan tampilkan popup pada halaman login
  // dan detail pemulihan milik Super Admin.

  const show = isMaintenance && !isLoginPage && !(isSuperAdmin && isRestoreDetail);

  // ==========================================
  // RETRY
  // ==========================================

  const handleRetry = () => {
    window.location.reload();
  };

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <Modal show={show} closeable={false} showHeader={false} maxWidth="md">
      <div
        className="
          rounded-xl bg-white
          px-6 py-7
          dark:bg-slate-900
          sm:px-8 sm:py-8
        "
      >
        {/* ICON */}

        <div className="mb-5 flex justify-center">
          <div
            className="
              flex size-18 items-center
              justify-center rounded-full
              bg-blue-50 text-primary-600
              dark:bg-blue-950
              dark:text-blue-400
            "
          >
            <IconServer size={34} strokeWidth={1.5} aria-hidden="true" />
          </div>
        </div>

        {/* TITLE */}

        <DialogTitle
          className="
            text-center text-lg
            font-semibold text-text-title
          "
        >
          Sistem Sedang Maintenance
        </DialogTitle>

        {/* DESCRIPTION */}

        <div
          className="
            mt-3 space-y-3 text-center
            text-sm leading-relaxed
            text-slate-500 dark:text-slate-400
          "
        >
          <p>
            Saat ini sistem sedang dalam pemeliharaan sehingga layanan tidak dapat diakses untuk
            sementara waktu.
          </p>

          <p>Mohon maaf atas ketidaknyamanan Anda. Silakan coba kembali secara berkala.</p>
        </div>

        {/* RETRY BUTTON */}

        <div className="mt-6">
          <Button
            type="button"
            label="Coba Lagi"
            variant="primary"
            icon={<IconRefresh size={17} strokeWidth={1.8} />}
            onClick={handleRetry}
            className="w-full"
          />
        </div>
      </div>
    </Modal>
  );
}
