import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";

import { useEffect, useState } from "react";

import MainLayout from "@/layouts/MainLayout";

import LoginPage from "@/features/auth-login/pages/LoginPage";

import { useAuth } from "@/features/auth-login/context/AuthContext";

import ProtectedRoute from "@/components/auth/ProtectedRoute";

import UnauthorizedPage from "@/pages/UnauthorizedPage";

import GlobalMaintenanceModal from "@/components/common/GlobalMaintenanceModal";

import { BACKUP_ROLES, MAINTENANCE_ROLES, MASTER_DATA_ROLES, REPORT_ROLES } from "@/types/auth";

import HelpdeskListPage from "@/features/helpdesk-list-detail/pages/HelpdeskListPage";
import HelpdeskDetailPage from "@/features/helpdesk-list-detail/pages/HelpdeskDetailPage";
import HelpdeskCreateTicketPage from "@/features/helpdesk-create/pages/HelpdeskCreateTicketPage";

import ScanBarcodePage from "@/features/helpdesk-create/pages/ScanBarcodePage";
import HelpdeskInventoryDetailPage from "@/features/helpdesk-create/pages/HelpdeskInventoryDetailPage";

import UserDetailPage from "@/features/master-data/users/pages/UserDetailPage";
import UserListPage from "@/features/master-data/users/pages/UserListPage";

import InventarisTikListPage from "@/features/inventaris/pages/InventarisTikListPage";
import InventarisTikDetailPage from "@/features/inventaris/pages/InventarisTikDetailPage";
import InventarisSarprasListPage from "@/features/inventaris/pages/InventarisSarprasListPage";
import InventarisSarprasDetailPage from "@/features/inventaris/pages/InventarisSarprasDetailPage";
import CreateInventoryPage from "@/features/inventory-create-change/pages/CreateInventoryPage";
import EditInventoryPage from "@/features/inventory-create-change/pages/EditInventoryPage";

import NotificationMobilePage from "@/features/notification/pages/NotificationMobilePage";

import DaftarMaintenancePage from "@/features/maintenance/pages/DaftarMaintenancePage";
import TambahJadwalMaintenancePage from "@/features/maintenance/pages/TambahJadwalMaintenancePage";
import DetailJadwalMaintenancePage from "@/features/maintenance/pages/DetailJadwalMaintenancePage";
import UbahJadwalMaintenancePage from "@/features/maintenance/pages/UbahJadwalMaintenancePage";
import CatatHasilMaintenancePage from "@/features/maintenance/pages/CatatHasilMaintenancePage";

import BackupDataPage from "@/features/back-up-data/pages/BackupDataPage";

import RequestSayaPage from "@/features/design-graphic/pages/RequestSayaPage";
import BuatRequestDesainPage from "@/features/design-graphic/pages/BuatRequestDesainPage";
import KelolaRequestPage from "@/features/design-graphic/pages/KelolaRequestPage";
import TugasDesainPage from "@/features/design-graphic/pages/TugasDesainPage";
import GraphicDesignDetailPage from "@/features/grapic-design-detail/pages/GraphicDesignDetailPage";

import DashboardPage from "@/features/dashboard/pages/DashboardPage";
import ReportPage from "@/features/report/pages/ReportPage";

import { getPageTitle } from "@/utils/pageTitle";

// ==========================================
// RESPONSIVE NOTIFICATION ROUTE
// ==========================================

function ResponsiveNotificationRoute() {
  const navigate = useNavigate();

  const location = useLocation();

  const [isMobile, setIsMobile] = useState(() => window.matchMedia("(max-width: 767px)").matches);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(max-width: 767px)");

    const handleChange = (event: MediaQueryListEvent) => {
      setIsMobile(event.matches);
    };

    mediaQuery.addEventListener("change", handleChange);

    return () => {
      mediaQuery.removeEventListener("change", handleChange);
    };
  }, []);

  useEffect(() => {
    if (!isMobile) {
      const previousPath = location.state?.from;

      const destination =
        typeof previousPath === "string" &&
        previousPath.startsWith("/") &&
        !previousPath.startsWith("//") &&
        !previousPath.startsWith("/\\") &&
        previousPath.split(/[?#]/)[0] !== "/notification"
          ? previousPath
          : "/";

      navigate(destination, {
        replace: true,
      });
    }
  }, [isMobile, navigate, location.state]);

  if (!isMobile) {
    return null;
  }

  return <NotificationMobilePage />;
}

// ==========================================
// ROLE AWARE HELPDESK
// ==========================================

function RoleAwareHelpdeskList() {
  const location = useLocation();

  const { user } = useAuth();

  const isSuperAdmin = user?.role === "super-admin";

  const pathname = location.pathname;

  if (isSuperAdmin) {
    if (pathname === "/helpdesk") {
      return <Navigate to={`/helpdesk/tik${location.search}`} replace />;
    }

    return <HelpdeskListPage />;
  }

  // Petugas Sarpras & Koordinator Sarpras: jika mengakses /helpdesk, arahkan ke /helpdesk/sarpras
  if (user?.role === "petugas-sarpras" || user?.role === "koordinator-sarpras") {
    if (pathname === "/helpdesk") {
      return <Navigate to={`/helpdesk/sarpras${location.search}`} replace />;
    }
    return <HelpdeskListPage />;
  }

  // Petugas TIK: jika mengakses /helpdesk, arahkan ke /helpdesk/tik
  if (user?.role === "petugas-tik") {
    if (pathname === "/helpdesk") {
      return <Navigate to={`/helpdesk/tik${location.search}`} replace />;
    }
    return <HelpdeskListPage />;
  }

  return <HelpdeskListPage />;
}

// ==========================================
// APPLICATION ROUTES
// ==========================================

function AppRoutes() {
  const location = useLocation();

  // ==========================================
  // PAGE TITLE
  // ==========================================

  useEffect(() => {
    document.title = getPageTitle(location.pathname);
  }, [location.pathname]);

  // ==========================================
  // LOGIN ROUTE
  // ==========================================

  if (location.pathname === "/login") {
    return (
      <Routes>
        <Route path="/login" element={<LoginPage />} />
      </Routes>
    );
  }

  // ==========================================
  // PROTECTED ROUTES
  // ==========================================

  return (
    <ProtectedRoute>
      <MainLayout>
        <Routes>
          {/* ======================================
              DASHBOARD
          ====================================== */}

          <Route path="/" element={<DashboardPage />} />

          <Route path="/dashboard" element={<Navigate to="/" replace />} />

          {/* ======================================
              HELPDESK
          ====================================== */}

          <Route path="/helpdesk" element={<RoleAwareHelpdeskList />} />

          <Route path="/helpdesk/tik" element={<RoleAwareHelpdeskList />} />

          <Route path="/helpdesk/sarpras" element={<RoleAwareHelpdeskList />} />

          <Route path="/helpdesk/tik/:ticketId" element={<HelpdeskDetailPage />} />

          <Route path="/helpdesk/sarpras/:ticketId" element={<HelpdeskDetailPage />} />

          <Route path="/helpdesk/create" element={<HelpdeskCreateTicketPage />} />

          <Route path="/scan" element={<ScanBarcodePage />} />

          <Route path="/helpdesk/inventory-detail" element={<HelpdeskInventoryDetailPage />} />

          {/* ======================================
              MASTER DATA
          ====================================== */}

          <Route element={<ProtectedRoute allowedRoles={MASTER_DATA_ROLES} />}>
            <Route path="/master-data" element={<Navigate to="/master-data/users" replace />} />

            <Route path="/master-data/users" element={<UserListPage />} />

            <Route path="/master-data/users/:userId" element={<UserDetailPage />} />
          </Route>

          {/* ======================================
              INVENTARIS TIK
          ====================================== */}

          <Route path="/inventory/tik" element={<InventarisTikListPage />} />

          <Route path="/inventory/tik/:id" element={<InventarisTikDetailPage />} />

          {/* ======================================
              INVENTARIS SARPRAS
          ====================================== */}

          <Route path="/inventory/sarpras" element={<InventarisSarprasListPage />} />

          <Route path="/inventory/sarpras/:id" element={<InventarisSarprasDetailPage />} />

          {/* ======================================
              CREATE INVENTORY
          ====================================== */}

          <Route
            path="/inventory/tik/create"
            element={<CreateInventoryPage inventoryType="tik" />}
          />

          <Route
            path="/inventory/sarpras/create"
            element={<CreateInventoryPage inventoryType="sarpras" />}
          />

          {/* ======================================
              EDIT INVENTORY
          ====================================== */}

          <Route
            path="/inventory/tik/:id/edit"
            element={<EditInventoryPage inventoryType="tik" />}
          />

          <Route
            path="/inventory/sarpras/:id/edit"
            element={<EditInventoryPage inventoryType="sarpras" />}
          />

          {/* ======================================
              NOTIFICATION
          ====================================== */}

          <Route path="/notification" element={<ResponsiveNotificationRoute />} />

          {/* ======================================
              BACK UP DATA
          ====================================== */}

          <Route
            path="/back-up-data"
            element={
              <ProtectedRoute allowedRoles={BACKUP_ROLES}>
                <BackupDataPage />
              </ProtectedRoute>
            }
          />

          {/* ======================================
              MAINTENANCE
          ====================================== */}

          <Route element={<ProtectedRoute allowedRoles={MAINTENANCE_ROLES} />}>
            <Route path="/maintenance" element={<DaftarMaintenancePage />} />

            <Route
              element={<ProtectedRoute allowedRoles={["super-admin", "koordinator-sarpras"]} />}
            >
              <Route path="/maintenance/create" element={<TambahJadwalMaintenancePage />} />
              <Route path="/maintenance/:id/edit" element={<UbahJadwalMaintenancePage />} />
            </Route>

            <Route path="/maintenance/:id" element={<DetailJadwalMaintenancePage />} />

            <Route path="/maintenance/:id/catat-hasil" element={<CatatHasilMaintenancePage />} />
          </Route>

          {/* ======================================
              DESAIN GRAFIS
          ====================================== */}

          <Route
            path="/design-graphic"
            element={<Navigate to="/design-graphic/my-requests" replace />}
          />

          <Route path="/design-graphic/my-requests" element={<RequestSayaPage />} />

          <Route path="/design-graphic/create" element={<BuatRequestDesainPage />} />

          <Route path="/design-graphic/manage-requests" element={<KelolaRequestPage />} />

          <Route path="/design-graphic/assigned-tasks" element={<TugasDesainPage />} />

          <Route path="/design-graphic/:designId" element={<GraphicDesignDetailPage />} />

          <Route path="/graphic-design/:designId" element={<GraphicDesignDetailPage />} />

          {/* ======================================
              LAPORAN
          ====================================== */}

          <Route element={<ProtectedRoute allowedRoles={REPORT_ROLES} />}>
            <Route path="/report" element={<ReportPage />} />
          </Route>

          {/* ======================================
              UNAUTHORIZED
          ====================================== */}

          <Route path="/unauthorized" element={<UnauthorizedPage />} />

          {/* ======================================
              FALLBACK
          ====================================== */}

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </MainLayout>
    </ProtectedRoute>
  );
}

// ==========================================
// MAIN APP
// ==========================================

function App() {
  return (
    <>
      {/* APPLICATION ROUTES */}

      <AppRoutes />

      {/* GLOBAL MAINTENANCE MODAL */}

      <GlobalMaintenanceModal />
    </>
  );
}

export default App;
