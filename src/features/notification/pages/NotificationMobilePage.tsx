import { useEffect, useRef, useState } from "react";

import { IconArrowLeft, IconChevronDown, IconChevronUp } from "@tabler/icons-react";

import { useLocation, useNavigate } from "react-router-dom";

import { useToast } from "@/components/ui/ui-template/UseToast";

import NotificationItem from "../components/NotificationItem";

import { notificationService, mapNotification } from "../services/notificationService";

import { notifyNotificationUpdated } from "../utils/notificationEvents";

import type { Notification } from "../types/notification.types";

type NotificationTab = "all" | "unread";

type NotificationGroup = "today" | "yesterday" | "previous";

const GROUP_LABELS: Record<NotificationGroup, string> = {
  today: "HARI INI",
  yesterday: "KEMARIN",
  previous: "SEBELUMNYA",
};

const GROUP_ORDER: NotificationGroup[] = ["today", "yesterday", "previous"];

const NOTIFICATION_LIMIT = 5;

// =====================================
// DATE HELPERS
// =====================================

// Mengambil tanggal berdasarkan zona waktu WIB
function getJakartaDateKey(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

// Menentukan kelompok notifikasi
function getNotificationGroup(createdAt: string, now: Date): NotificationGroup {
  const notificationDate = new Date(createdAt);

  if (Number.isNaN(notificationDate.getTime())) {
    return "previous";
  }

  const todayKey = getJakartaDateKey(now);

  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  const yesterdayKey = getJakartaDateKey(yesterday);
  const notificationKey = getJakartaDateKey(notificationDate);

  if (notificationKey === todayKey) {
    return "today";
  }

  if (notificationKey === yesterdayKey) {
    return "yesterday";
  }

  return "previous";
}

export default function NotificationMobilePage() {
  const { showToast } = useToast();

  const navigate = useNavigate();
  const location = useLocation();

  const [activeTab, setActiveTab] = useState<NotificationTab>("all");

  const [notifications, setNotifications] = useState<Notification[]>([]);

  const [unreadCount, setUnreadCount] = useState(0);

  const [isLoading, setIsLoading] = useState(true);

  const [error, setError] = useState<string | null>(null);

  // Menyimpan kelompok yang menampilkan semua notifikasi
  const [expandedGroups, setExpandedGroups] = useState<Set<NotificationGroup>>(() => new Set());

  // Menyimpan notifikasi yang detailnya terbuka
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());

  // Menyimpan notifikasi yang sudah dibaca
  // tetapi detailnya masih terbuka
  const [visibleReadIds, setVisibleReadIds] = useState<Set<string>>(() => new Set());

  const readingIds = useRef(new Set<string>());

  const notificationsRef = useRef<Notification[]>([]);

  const unreadCountRef = useRef(0);

  // =====================================
  // KEMBALI KE HALAMAN SEBELUMNYA
  // =====================================

  const handleBack = () => {
    const from = location.state?.from;

    if (typeof from === "string" && from.startsWith("/") && !from.startsWith("//")) {
      navigate(from, { replace: true });
    } else {
      navigate("/dashboard", { replace: true });
    }
  };

  // =====================================
  // REDIRECT KETIKA LAYAR DESKTOP
  // =====================================

  useEffect(() => {
    const mediaQuery = window.matchMedia("(min-width: 768px)");

    const handleResize = () => {
      if (mediaQuery.matches) {
        navigate("/dashboard", { replace: true });
      }
    };

    handleResize();

    mediaQuery.addEventListener("change", handleResize);

    return () => {
      mediaQuery.removeEventListener("change", handleResize);
    };
  }, [navigate]);

  // =====================================
  // FETCH NOTIFIKASI
  // =====================================

  useEffect(() => {
    let active = true;

    const fetchNotifications = async () => {
      try {
        setIsLoading(true);
        setError(null);

        const response = await notificationService.getNotifications();

        if (!active) return;

        const mappedNotifications = response.data.map(mapNotification);

        notificationsRef.current = mappedNotifications;
        unreadCountRef.current = response.unread_count;

        setNotifications(mappedNotifications);
        setUnreadCount(response.unread_count);
      } catch (error) {
        console.error("Gagal mengambil notifikasi:", error);

        if (active) {
          setError("Gagal memuat notifikasi.");
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    void fetchNotifications();

    return () => {
      active = false;
    };
  }, []);

  // =====================================
  // FILTER NOTIFIKASI
  // =====================================

  const filteredNotifications =
    activeTab === "unread"
      ? notifications.filter(
          (notification) => !notification.isRead || visibleReadIds.has(notification.id),
        )
      : notifications;

  // =====================================
  // PENGELOMPOKAN NOTIFIKASI
  // =====================================

  const now = new Date();

  const groupedNotifications: Record<NotificationGroup, Notification[]> = {
    today: [],
    yesterday: [],
    previous: [],
  };

  filteredNotifications.forEach((notification) => {
    const group = getNotificationGroup(notification.createdAtRaw, now);

    groupedNotifications[group].push(notification);
  });

  // =====================================
  // PERPINDAHAN TAB
  // =====================================

  const handleTabChange = (tab: NotificationTab) => {
    if (activeTab === tab) return;

    setActiveTab(tab);

    // Reset setiap kelompok menjadi maksimal 5 item
    setExpandedGroups(new Set());
  };

  // =====================================
  // TAMPILKAN LEBIH BANYAK / LEBIH SEDIKIT
  // =====================================

  const handleToggleGroup = (group: NotificationGroup) => {
    setExpandedGroups((previous) => {
      const next = new Set(previous);

      if (next.has(group)) {
        next.delete(group);
      } else {
        next.add(group);
      }

      return next;
    });
  };

  // =====================================
  // MENANDAI NOTIFIKASI SUDAH DIBACA
  // =====================================

  const handleRead = async (id: string) => {
    const notification = notificationsRef.current.find((item) => item.id === id);

    if (!notification || notification.isRead || readingIds.current.has(id)) {
      return;
    }

    readingIds.current.add(id);

    // Pertahankan notifikasi apabila dibuka
    // dari tab Belum dibaca
    if (activeTab === "unread") {
      setVisibleReadIds((prev) => {
        const next = new Set(prev);

        next.add(id);

        return next;
      });
    }

    try {
      // Update status di backend
      await notificationService.markAsRead(id);

      // Update status lokal
      const updatedNotifications = notificationsRef.current.map((item) =>
        item.id === id ? { ...item, isRead: true } : item,
      );

      notificationsRef.current = updatedNotifications;

      setNotifications(updatedNotifications);

      // Kurangi jumlah notifikasi belum dibaca
      const newUnreadCount = Math.max(0, unreadCountRef.current - 1);

      unreadCountRef.current = newUnreadCount;

      setUnreadCount(newUnreadCount);

      // Sinkronkan badge notifikasi di header
      notifyNotificationUpdated();
    } catch (error) {
      console.error("Gagal menandai notifikasi:", error);

      setVisibleReadIds((prev) => {
        const next = new Set(prev);

        next.delete(id);

        return next;
      });

      showToast("Gagal menandai notifikasi sebagai sudah dibaca.", "error");
    } finally {
      readingIds.current.delete(id);
    }
  };

  // =====================================
  // BUKA / TUTUP DETAIL NOTIFIKASI
  // =====================================

  const handleToggleExpanded = (id: string, expanded: boolean) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);

      if (expanded) {
        next.add(id);
      } else {
        next.delete(id);
      }

      return next;
    });

    // Setelah detail ditutup, notifikasi yang sudah
    // dibaca tidak lagi ditampilkan pada tab Belum dibaca
    if (!expanded) {
      setVisibleReadIds((prev) => {
        const next = new Set(prev);

        next.delete(id);

        return next;
      });
    }
  };

  return (
    <div
      className="
        min-h-screen
        bg-background pb-16
        text-slate-800

        dark:bg-slate-900
        dark:text-slate-100
      "
    >
      {/* HEADER & TAB NAVIGATION */}
      <div
        className="
          sticky top-0 z-30
          bg-white
          dark:bg-slate-900
        "
      >
        {/* HEADER */}
        <div className="flex items-center gap-3 px-4 pt-4">
          <button
            type="button"
            onClick={handleBack}
            aria-label="Kembali ke halaman sebelumnya"
            className="
              flex h-9 w-9 shrink-0
              items-center justify-center
              rounded-lg
              text-slate-600

              transition-colors duration-150

              hover:bg-slate-100
              active:bg-slate-200

              focus-visible:outline-none
              focus-visible:ring-2
              focus-visible:ring-slate-400/30

              dark:text-slate-300
              dark:hover:bg-slate-800
              dark:active:bg-slate-700
              dark:focus-visible:ring-slate-500/40
            "
          >
            <IconArrowLeft size={22} strokeWidth={2} />
          </button>

          <h1 className="text-lg font-semibold text-slate-800 dark:text-slate-100">Notifikasi</h1>
        </div>

        {/* TAB NAVIGATION */}
        <div
          className="
            mt-3 flex gap-5
            border-b border-slate-200
            bg-white px-4

            dark:border-slate-700
            dark:bg-slate-900
          "
        >
          {/* SEMUA NOTIFIKASI */}
          <button
            type="button"
            onClick={() => handleTabChange("all")}
            aria-pressed={activeTab === "all"}
            className={`
              relative py-3 text-xs
              transition-colors duration-150

              focus-visible:outline-none
              focus-visible:ring-2
              focus-visible:ring-slate-400/30

              ${
                activeTab === "all"
                  ? `
                    font-semibold
                    text-primary-600
                    dark:text-blue-300
                  `
                  : `
                    text-slate-500
                    hover:text-slate-700
                    dark:text-slate-400
                    dark:hover:text-slate-200
                  `
              }
            `}
          >
            Semua notifikasi
            {activeTab === "all" && (
              <span
                className="
                  absolute inset-x-0 bottom-0
                  h-0.5 rounded-full
                  bg-primary-600
                  dark:bg-blue-400
                "
              />
            )}
          </button>

          {/* BELUM DIBACA */}
          <button
            type="button"
            onClick={() => handleTabChange("unread")}
            aria-pressed={activeTab === "unread"}
            className={`
              relative py-3 text-xs
              transition-colors duration-150

              focus-visible:outline-none
              focus-visible:ring-2
              focus-visible:ring-slate-400/30

              ${
                activeTab === "unread"
                  ? `
                    font-semibold
                    text-primary-600
                    dark:text-blue-300
                  `
                  : `
                    text-slate-500
                    hover:text-slate-700
                    dark:text-slate-400
                    dark:hover:text-slate-200
                  `
              }
            `}
          >
            Belum dibaca ({unreadCount})
            {activeTab === "unread" && (
              <span
                className="
                  absolute inset-x-0 bottom-0
                  h-0.5 rounded-full
                  bg-primary-600
                  dark:bg-blue-400
                "
              />
            )}
          </button>
        </div>
      </div>

      {/* DAFTAR NOTIFIKASI */}
      <div className="pb-4">
        {isLoading ? (
          /* LOADING STATE */
          <div className="flex items-center justify-center py-16">
            <p className="text-sm text-slate-500 dark:text-slate-400">Memuat notifikasi...</p>
          </div>
        ) : error ? (
          /* ERROR STATE */
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <p className="text-sm text-red-500 dark:text-red-400">{error}</p>
          </div>
        ) : filteredNotifications.length > 0 ? (
          GROUP_ORDER.map((group) => {
            const items = groupedNotifications[group];

            if (items.length === 0) return null;

            const isGroupExpanded = expandedGroups.has(group);

            const hasMore = items.length > NOTIFICATION_LIMIT;

            const remainingCount = items.length - NOTIFICATION_LIMIT;

            const visibleItems = isGroupExpanded ? items : items.slice(0, NOTIFICATION_LIMIT);

            return (
              <div key={group} className="mb-4">
                {/* JUDUL KELOMPOK */}
                <div className="flex items-center justify-between px-5 pt-4 pb-1">
                  <p
                    className="
                      text-[11px] font-medium
                      uppercase tracking-wider
                      text-slate-500
                      dark:text-slate-400
                    "
                  >
                    {GROUP_LABELS[group]}
                  </p>

                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {items.length} notifikasi
                  </span>
                </div>

                {/* DAFTAR ITEM NOTIFIKASI */}
                <div>
                  {visibleItems.map((notification) => (
                    <NotificationItem
                      key={notification.id}
                      notification={notification}
                      onRead={handleRead}
                      expanded={expandedIds.has(notification.id)}
                      onToggleExpanded={handleToggleExpanded}
                    />
                  ))}
                </div>

                {/* TAMPILKAN LEBIH BANYAK / LEBIH SEDIKIT */}
                {hasMore && (
                  <div className="mx-3 mt-2">
                    <button
                      type="button"
                      aria-expanded={isGroupExpanded}
                      onClick={() => handleToggleGroup(group)}
                      className="
                        flex w-full items-center
                        justify-center gap-2
                        rounded-lg px-3 py-2.5

                        text-xs font-medium
                        text-primary-600

                        transition-colors duration-150

                        hover:bg-slate-100
                        active:bg-slate-200

                        focus-visible:outline-none
                        focus-visible:ring-2
                        focus-visible:ring-slate-400/30

                        dark:text-blue-300
                        dark:hover:bg-slate-800
                        dark:active:bg-slate-700
                      "
                    >
                      {isGroupExpanded ? (
                        <>
                          Tampilkan lebih sedikit
                          <IconChevronUp size={16} strokeWidth={1.8} />
                        </>
                      ) : (
                        <>
                          Tampilkan lebih banyak ({remainingCount})
                          <IconChevronDown size={16} strokeWidth={1.8} />
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            );
          })
        ) : (
          /* EMPTY STATE */
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
              Tidak ada notifikasi
            </p>

            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {activeTab === "unread"
                ? "Semua notifikasi telah dibaca."
                : "Tidak ada notifikasi yang tersedia."}
            </p>
          </div>
        )}
      </div>

      {/* BOTTOM NAVIGATION */}
      <nav
        className="
          fixed bottom-0 left-0 right-0 z-20
          flex h-14 items-center justify-around
          border-t border-slate-200
          bg-white

          dark:border-slate-700
          dark:bg-slate-900
        "
      >
        <span className="text-[10px] text-slate-500 dark:text-slate-400">Dashboard</span>

        <span className="text-[10px] font-semibold text-primary-600 dark:text-blue-300">
          Notifikasi
        </span>

        <span className="text-[10px] text-slate-500 dark:text-slate-400">Profil</span>
      </nav>
    </div>
  );
}
