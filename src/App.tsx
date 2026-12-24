import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";

import { lazy, Suspense, useEffect, useState } from "react";

import MainLayout from "@/layouts/MainLayout";

import LoginPage from "@/features/auth-login/pages/LoginPage";
import SsoCallbackPage from "@/features/auth-login/pages/SsoCallbackPage";

import { useAuth } from "@/features/auth-login/context/AuthContext";

import ProtectedRoute from "@/components/auth/ProtectedRoute";

import UnauthorizedPage from "@/pages/UnauthorizedPage";

import GlobalMaintenanceModal from "@/components/common/GlobalMaintenanceModal";

import { BACKUP_ROLES, MAINTENANCE_ROLES, MASTER_DATA_ROLES, REPORT_ROLES } from "@/types/auth";

import { getPageTitle } from "@/utils/pageTitle";

// ==========================================
// LAZY LOADED PAGES
// ==========================================

const HelpdeskListPage = lazy(
  () => import("@/features/helpdesk-list-detail/pages/HelpdeskListPage"),
);
const HelpdeskDetailPage = lazy(
  () => import("@/features/helpdesk-list-detail/pages/HelpdeskDetailPage"),
);
const HelpdeskCreateTicketPage = lazy(
  () => import("@/features/helpdesk-create/pages/HelpdeskCreateTicketPage"),
);

// const ScanBarcodePage = lazy(() => import("@/features/helpdesk-create/pages/ScanBarcodePage"));
const HelpdeskInventoryDetailPage = lazy(
  () => import("@/features/helpdesk-create/pages/HelpdeskInventoryDetailPage"),
);

const UserDetailPage = lazy(() => import("@/features/master-data/users/pages/UserDetailPage"));
const UserListPage = lazy(() => import("@/features/master-data/users/pages/UserListPage"));

const InventarisTikListPage = lazy(
  () => import("@/features/inventaris/pages/InventarisTikListPage"),
);
const InventarisTikDetailPage = lazy(
  () => import("@/features/inventaris/pages/InventarisTikDetailPage"),
);
const InventarisSarprasListPage = lazy(
  () => import("@/features/inventaris/pages/InventarisSarprasListPage"),
);
const InventarisSarprasDetailPage = lazy(
  () => import("@/features/inventaris/pages/InventarisSarprasDetailPage"),
);
const CreateInventoryPage = lazy(
  () => import("@/features/inventory-create-change/pages/CreateInventoryPage"),
);
const EditInventoryPage = lazy(
  () => import("@/features/inventory-create-change/pages/EditInventoryPage"),
);

const NotificationMobilePage = lazy(
  () => import("@/features/notification/pages/NotificationMobilePage"),
);

const DaftarMaintenancePage = lazy(
  () => import("@/features/maintenance/pages/DaftarMaintenancePage"),
);
const TambahJadwalMaintenancePage = lazy(
  () => import("@/features/maintenance/pages/TambahJadwalMaintenancePage"),
);
const DetailJadwalMaintenancePage = lazy(
  () => import("@/features/maintenance/pages/DetailJadwalMaintenancePage"),
);
const UbahJadwalMaintenancePage = lazy(
  () => import("@/features/maintenance/pages/UbahJadwalMaintenancePage"),
);
const CatatHasilMaintenancePage = lazy(
  () => import("@/features/maintenance/pages/CatatHasilMaintenancePage"),
);

const BackupDataPage = lazy(() => import("@/features/back-up-data/pages/BackupDataPage"));

const RequestSayaPage = lazy(() => import("@/features/design-graphic/pages/RequestSayaPage"));
const BuatRequestDesainPage = lazy(
  () => import("@/features/design-graphic/pages/BuatRequestDesainPage"),
);
const KelolaRequestPage = lazy(() => import("@/features/design-graphic/pages/KelolaRequestPage"));
const TugasDesainPage = lazy(() => import("@/features/design-graphic/pages/TugasDesainPage"));
const GraphicDesignDetailPage = lazy(
  () => import("@/features/grapic-design-detail/pages/GraphicDesignDetailPage"),
);

const DashboardPage = lazy(() => import("@/features/dashboard/pages/DashboardPage"));
const ReportPage = lazy(() => import("@/features/report/pages/ReportPage"));

function PageLoading() {
  return (
    <div role="status" className="flex min-h-40 flex-col items-center justify-center gap-3 py-8">
      <span
        aria-hidden="true"
        className="size-6 rounded-full border-2 border-current border-r-transparent motion-safe:animate-spin"
      />
      <p className="text-sm">Memuat halaman...</p>
    </div>
  );
}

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

  if (location.pathname === "/login" || location.pathname === "/sso/callback") {
    return (
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/sso/callback" element={<SsoCallbackPage />} />
      </Routes>
    );
  }

  // ==========================================
  // PROTECTED ROUTES
  // ==========================================

  return (
    <ProtectedRoute>
      <MainLayout>
        <Suspense fallback={<PageLoading />}>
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

            {/* <Route path="/scan" element={<ScanBarcodePage />} /> */}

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
        </Suspense>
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
