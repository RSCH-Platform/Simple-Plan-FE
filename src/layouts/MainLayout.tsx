import { useEffect, useRef, useState, type ReactNode } from "react";

import { useLocation, useNavigate } from "react-router-dom";

import BottomNav, { type MobileNavTab } from "@/components/layout/BottomNav";

import MobileHeader from "@/components/layout/MobileHeader";
import NavbarHeader from "@/components/layout/NavbarHeader";
import MobileSidebar from "@/components/layout/MobileSidebar";
import Sidebar from "@/components/Sidebar/Sidebar";

import { getUser } from "@/features/auth-login/services/authStorage";

import NotificationDrawer from "@/features/notification/components/NotificationDrawer";

import { notificationService } from "@/features/notification/services/notificationService";

import {
  NOTIFICATION_UPDATED_EVENT,
  OPEN_NOTIFICATION_DRAWER_EVENT,
} from "@/features/notification/utils/notificationEvents";

// ==========================================
// TYPES
// ==========================================

interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface MainLayoutProps {
  children: ReactNode;
  breadcrumbs?: BreadcrumbItem[];
  notificationCount?: number;
}

// ==========================================
// NOTIFICATION BREAKPOINT
// ==========================================

// Di bawah 768px: halaman notifikasi.
// Mulai 768px: notification slide-over.
//
// Mengikuti breakpoint "md" Tailwind.
const NOTIFICATION_DRAWER_BREAKPOINT = "(min-width: 768px)";

// ==========================================
// MAIN LAYOUT
// ==========================================

export default function MainLayout({
  children,
  breadcrumbs = [],
  notificationCount = 0,
}: MainLayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();

  const [isDarkMode, setIsDarkMode] = useState(false);

  const [showNotificationDrawer, setShowNotificationDrawer] = useState(false);

  const [unreadCount, setUnreadCount] = useState(notificationCount);

  const [showMobileSidebar, setShowMobileSidebar] = useState(false);

  const knownNotificationIds = useRef<Set<string> | null>(null);
  const notificationAudio = useRef<HTMLAudioElement | null>(null);

  const activeTab: MobileNavTab = (() => {
    if (location.pathname.startsWith("/inventaris") || location.pathname.startsWith("/inventory")) {
      return "inventaris";
    }

    if (
      location.pathname.startsWith("/design-graphic") ||
      location.pathname.startsWith("/graphic-design")
    ) {
      return "design-graphic";
    }

    if (location.pathname.startsWith("/helpdesk")) {
      return "helpdesk";
    }

    if (location.pathname === "/" || location.pathname.startsWith("/dashboard")) {
      return "dashboard";
    }

    if (location.pathname.startsWith("/master-data") || location.pathname.startsWith("/profile")) {
      return "profile";
    }

    return "helpdesk";
  })();

  const handleTabChange = (tab: MobileNavTab) => {
    if (tab === "dashboard") {
      navigate("/");
    } else if (tab === "helpdesk") {
      navigate("/helpdesk/tik");
    } else if (tab === "inventaris") {
      navigate("/inventaris/tik");
    } else if (tab === "design-graphic") {
      navigate("/design-graphic/my-requests");
    } else if (tab === "profile") {
      navigate("/master-data/users");
    }
  };

  const toggleDarkMode = () => {
    setIsDarkMode((prev) => !prev);
  };

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDarkMode);

    return () => {
      document.documentElement.classList.remove("dark");
    };
  }, [isDarkMode]);

  useEffect(() => {
    const audio = new Audio("/sounds/notification.mp3");

    audio.preload = "auto";
    audio.volume = 0.5;

    notificationAudio.current = audio;

    return () => {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();

      if (notificationAudio.current === audio) {
        notificationAudio.current = null;
      }
    };
  }, []);

  useEffect(() => {
    let active = true;
    let isFetching = false;

    const fetchNotifications = async () => {
      if (isFetching) return;
      isFetching = true;

      try {
        const response = await notificationService.getNotifications();
        if (!active) return;

        setUnreadCount(response.unread_count);

        const currentIds = new Set(response.data.map((notification) => String(notification.id)));

        if (knownNotificationIds.current === null) {
          knownNotificationIds.current = currentIds;
          return;
        }

        const hasNewNotification = response.data.some(
          (notification) =>
            !notification.is_read && !knownNotificationIds.current?.has(String(notification.id)),
        );

        const updatedIds = new Set([...knownNotificationIds.current, ...currentIds]);
        knownNotificationIds.current = updatedIds;

        if (hasNewNotification) {
          const audio = notificationAudio.current;
          if (audio) {
            audio.pause();
            audio.currentTime = 0;
            void audio.play().catch((error) => {
              console.warn("Suara notifikasi diblokir browser atau gagal diputar:", error);
            });
          }
        }
      } catch (error) {
        if (active) {
          console.error("Gagal memperbarui notifikasi:", error);
        }
      } finally {
        isFetching = false;
      }
    };

    void fetchNotifications();

    const interval = window.setInterval(() => {
      void fetchNotifications();
    }, 10000);

    const handleNotificationUpdated = () => {
      void fetchNotifications();
    };

    const handleOpenNotificationDrawer = () => {
      const isTabletOrLarger = window.matchMedia(NOTIFICATION_DRAWER_BREAKPOINT).matches;
      if (isTabletOrLarger) {
        setShowNotificationDrawer(true);
        return;
      }
      navigate("/notification", {
        state: {
          from: `${window.location.pathname}${window.location.search}${window.location.hash}`,
        },
      });
    };

    window.addEventListener(NOTIFICATION_UPDATED_EVENT, handleNotificationUpdated);
    window.addEventListener(OPEN_NOTIFICATION_DRAWER_EVENT, handleOpenNotificationDrawer);

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void fetchNotifications();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    const handleOnline = () => {
      void fetchNotifications();
    };

    window.addEventListener("online", handleOnline);

    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener(NOTIFICATION_UPDATED_EVENT, handleNotificationUpdated);
      window.removeEventListener(OPEN_NOTIFICATION_DRAWER_EVENT, handleOpenNotificationDrawer);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("online", handleOnline);
    };
  }, [navigate]);

  const handleMobileNotificationClick = () => {
    const isTabletOrLarger = window.matchMedia(NOTIFICATION_DRAWER_BREAKPOINT).matches;

    // TABLET: OPEN SLIDE-OVER
    if (isTabletOrLarger) {
      setShowNotificationDrawer(true);
      return;
    }

    // MOBILE: OPEN NOTIFICATION PAGE
    if (location.pathname === "/notification") {
      return;
    }

    navigate("/notification", {
      state: {
        from: `${location.pathname}${location.search}${location.hash}`,
      },
    });
  };

  const handleNotificationClick = () => {
    setShowNotificationDrawer(true);
  };

  // ==========================================
  // CLOSE NOTIFICATION DRAWER
  // ==========================================

  const handleCloseNotification = () => {
    setShowNotificationDrawer(false);
  };

  // ==========================================
  // BREADCRUMB
  // ==========================================

  const getCurrentBreadcrumbs = (): BreadcrumbItem[] => {
    // Gunakan breadcrumb custom apabila tersedia.
    if (breadcrumbs.length > 0) {
      return breadcrumbs;
    }

    const path = location.pathname;
    const params = new URLSearchParams(location.search);

    const user = getUser();
    const role = user?.role;

    // ======================================
    // ROLE LABEL
    // ======================================

    const roleLabels: Record<string, string> = {
      "super-admin": "Super Admin",
      "koordinator-sarpras": "Koordinator Sarpras",
      "petugas-tik": "Petugas TIK",
      "petugas-sarpras": "Petugas Sarpras",
      manajemen: "Manajemen",
      management: "Manajemen",
      user: user?.jabatan || "User",
    };

    const roleLabel = roleLabels[role ?? ""] ?? "Pengguna";

    const base: BreadcrumbItem[] = [{ label: roleLabel }];

    // ======================================
    // DASHBOARD
    // ======================================

    if (path === "/" || path === "/dashboard") {
      return [...base, { label: "Dashboard" }];
    }

    // ======================================
    // MASTER DATA
    // ======================================

    if (path.startsWith("/master-data")) {
      const masterDataBase = [...base, { label: "Master Data" }];

      if (path === "/master-data" || path === "/master-data/users") {
        return masterDataBase;
      }

      return [...masterDataBase, { label: "Detail Pengguna" }];
    }

    // ======================================
    // HELPDESK
    // ======================================

    if (path.startsWith("/helpdesk") || path.startsWith("/manajemen/helpdesk")) {
      const helpdeskBase = [...base, { label: "Helpdesk" }];

      if (path === "/helpdesk/create") {
        return [...helpdeskBase, { label: "Buat Tiket" }];
      }

      if (path === "/helpdesk/scan") {
        return [...helpdeskBase, { label: "Buat Tiket" }, { label: "Scan Barcode" }];
      }

      if (path === "/helpdesk/inventory-detail") {
        return [...helpdeskBase, { label: "Detail Inventaris" }];
      }

      const helpdeskPath = path.replace(/^\/manajemen/, "");

      if (helpdeskPath.startsWith("/helpdesk/tik")) {
        const tikBase = [...helpdeskBase, { label: "Helpdesk TIK" }];

        if (helpdeskPath === "/helpdesk/tik") {
          return tikBase;
        }

        return [...tikBase, { label: "Detail Tiket" }];
      }

      if (helpdeskPath.startsWith("/helpdesk/sarpras")) {
        const sarprasBase = [...helpdeskBase, { label: "Helpdesk Sarpras" }];

        if (helpdeskPath === "/helpdesk/sarpras") {
          return sarprasBase;
        }

        return [...sarprasBase, { label: "Detail Tiket" }];
      }

      return helpdeskBase;
    }

    // ======================================
    // INVENTARIS ASET
    // ======================================

    if (path.startsWith("/inventaris") || path.startsWith("/inventory")) {
      const inventoryPath = path.replace(/^\/inventory(?=\/|$)/, "/inventaris");

      const inventoryBase = [...base, { label: "Inventaris Aset" }];

      const isTik = inventoryPath.startsWith("/inventaris/tik");

      const isSarpras = inventoryPath.startsWith("/inventaris/sarpras");

      if (!isTik && !isSarpras) {
        return inventoryBase;
      }

      const inventoryLabel = isTik ? "Inventaris TIK" : "Inventaris Sarpras";

      const inventoryTypeBase = [...inventoryBase, { label: inventoryLabel }];

      // TAMBAH INVENTARIS

      if (inventoryPath.endsWith("/create")) {
        return [...inventoryTypeBase, { label: "Tambah Inventaris" }];
      }

      // UBAH INVENTARIS

      if (inventoryPath.endsWith("/edit")) {
        return [...inventoryTypeBase, { label: "Ubah Inventaris" }];
      }

      // DAFTAR INVENTARIS

      if (inventoryPath === "/inventaris/tik" || inventoryPath === "/inventaris/sarpras") {
        return inventoryTypeBase;
      }

      // DETAIL INVENTARIS

      return [...inventoryTypeBase, { label: "Detail Inventaris" }];
    }

    // ======================================
    // MAINTENANCE
    // ======================================

    if (path.startsWith("/maintenance")) {
      const maintenanceBase = [...base, { label: "Maintenance" }];

      if (path === "/maintenance") {
        return maintenanceBase;
      }

      if (path === "/maintenance/create") {
        return [...maintenanceBase, { label: "Tambah Jadwal" }];
      }

      if (path.endsWith("/edit")) {
        return [...maintenanceBase, { label: "Ubah Jadwal" }];
      }

      if (path.endsWith("/catat-hasil")) {
        return [...maintenanceBase, { label: "Catat Hasil Maintenance" }];
      }

      return [...maintenanceBase, { label: "Detail Jadwal Maintenance" }];
    }

    // ======================================
    // BACK UP DATA
    // ======================================

    if (path.startsWith("/back-up-data")) {
      const backupBase = [...base, { label: "Back Up Data" }];

      const activeTab = params.get("tab");
      const restoreId = params.get("restoreId");

      // DETAIL PEMULIHAN

      if (activeTab === "restore" && restoreId) {
        return [...backupBase, { label: "Histori Pemulihan" }, { label: "Detail Pemulihan" }];
      }

      // HISTORI PEMULIHAN

      if (activeTab === "restore") {
        return [...backupBase, { label: "Histori Pemulihan" }];
      }

      // HISTORI BACK UP

      return [...backupBase, { label: "Histori Back Up" }];
    }

    // ======================================
    // DESAIN GRAFIS
    // ======================================

    if (path.startsWith("/design-graphic") || path.startsWith("/graphic-design")) {
      const designBase = [...base, { label: "Desain Grafis" }];

      // REQUEST SAYA

      if (path === "/design-graphic" || path === "/design-graphic/my-requests") {
        return [...designBase, { label: "Request Saya" }];
      }

      // BUAT REQUEST

      if (path === "/design-graphic/create") {
        return [...designBase, { label: "Buat Request" }];
      }

      // KELOLA REQUEST

      if (path === "/design-graphic/manage-requests") {
        const subLabel =
          role === "manajemen" || role === "management" ? "Rekap Desain" : "Kelola Request";

        return [...designBase, { label: subLabel }];
      }

      // TUGAS DESAIN

      if (path === "/design-graphic/assigned-tasks") {
        return [...designBase, { label: "Tugas Desain" }];
      }

      // DETAIL REQUEST

      return [...designBase, { label: "Detail Request Desain" }];
    }

    // ======================================
    // LAPORAN
    // ======================================

    if (path.startsWith("/report")) {
      return [...base, { label: "Laporan" }];
    }

    // ======================================
    // NOTIFIKASI
    // ======================================

    if (path.startsWith("/notification")) {
      return [...base, { label: "Notifikasi" }];
    }

    // ======================================
    // UNAUTHORIZED
    // ======================================

    if (path === "/unauthorized") {
      return [...base, { label: "Akses Ditolak" }];
    }

    // ======================================
    // FALLBACK
    // ======================================

    return base;
  };

  const currentBreadcrumbs = getCurrentBreadcrumbs();

  return (
    <>
      <div className="min-h-screen bg-background text-text transition-colors">
        <div className="flex h-screen overflow-hidden">
          <div className="hidden shrink-0 lg:flex">
            <Sidebar isDarkMode={isDarkMode} toggleDarkMode={toggleDarkMode} />
          </div>

          <div className="flex h-screen min-w-0 flex-1 flex-col overflow-hidden bg-background">
            <div className="shrink-0 lg:hidden">
              <MobileHeader
                isDarkMode={isDarkMode}
                onToggleDarkMode={toggleDarkMode}
                onNotificationClick={handleMobileNotificationClick}
                notificationCount={unreadCount}
                onMenuClick={() => setShowMobileSidebar(true)}
              />
            </div>

            <div className="hidden shrink-0 lg:block">
              <NavbarHeader
                breadcrumbs={currentBreadcrumbs}
                notificationCount={unreadCount}
                onNotificationClick={handleNotificationClick}
              />
            </div>

            <main className="min-h-0 min-w-0 flex-1 overflow-y-auto bg-background pb-20 lg:pb-0">
              {children}
            </main>

            <div className="shrink-0 lg:hidden">
              <BottomNav activeTab={activeTab} onTabChange={handleTabChange} />
            </div>
          </div>
        </div>
      </div>

      <NotificationDrawer show={showNotificationDrawer} onClose={handleCloseNotification} />

      {/* ====================================== */}
      {/* MOBILE SIDEBAR */}
      {/* ====================================== */}

      <MobileSidebar
        show={showMobileSidebar}
        onClose={() => setShowMobileSidebar(false)}
        isDarkMode={isDarkMode}
        toggleDarkMode={toggleDarkMode}
      />
    </>
  );
}
