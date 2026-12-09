import { useEffect, useRef, useState } from "react";

import { IconChevronDown, IconChevronUp } from "@tabler/icons-react";

import Modal from "@/components/ui/ui-template/Modal";
import { useToast } from "@/components/ui/ui-template/UseToast";

import NotificationItem from "./NotificationItem";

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

interface NotificationDrawerProps {
  show: boolean;
  onClose: () => void;
}

// =====================================
// DATE HELPERS
// =====================================

function getJakartaDateKey(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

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

export default function NotificationDrawer({ show, onClose }: NotificationDrawerProps) {
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<NotificationTab>("all");

  const [notifications, setNotifications] = useState<Notification[]>([]);

  const [unreadCount, setUnreadCount] = useState(0);

  const [isLoading, setIsLoading] = useState(false);

  const [error, setError] = useState<string | null>(null);

  // Menyimpan kelompok yang menampilkan semua notifikasi
  const [expandedGroups, setExpandedGroups] = useState<Set<NotificationGroup>>(() => new Set());

  // Menyimpan detail notifikasi yang sedang terbuka
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());

  // Menyimpan notifikasi yang sudah dibaca
  // tetapi masih perlu ditampilkan
  const [visibleReadIds, setVisibleReadIds] = useState<Set<string>>(() => new Set());

  const readingIds = useRef(new Set<string>());

  const notificationsRef = useRef<Notification[]>([]);

  const unreadCountRef = useRef(0);

  // =====================================
  // CLOSE DRAWER
  // =====================================

  const handleClose = () => {
    setExpandedIds(new Set());
    setVisibleReadIds(new Set());
    setExpandedGroups(new Set());
    setActiveTab("all");

    onClose();
  };

  // =====================================
  // FETCH NOTIFIKASI
  // =====================================

  useEffect(() => {
    if (!show) return;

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
  }, [show]);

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

    // Pertahankan notifikasi selama detailnya terbuka
    // khusus ketika dibuka dari tab Belum dibaca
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

      // Update daftar lokal
      const updatedNotifications = notificationsRef.current.map((item) =>
        item.id === id ? { ...item, isRead: true } : item,
      );

      notificationsRef.current = updatedNotifications;

      setNotifications(updatedNotifications);

      // Kurangi jumlah notifikasi belum dibaca
      const newUnreadCount = Math.max(0, unreadCountRef.current - 1);

      unreadCountRef.current = newUnreadCount;

      setUnreadCount(newUnreadCount);

      // Perbarui badge notifikasi di header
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

    // Ketika detail ditutup, hapus dari daftar
    // yang dipertahankan di tab Belum dibaca
    if (!expanded) {
      setVisibleReadIds((prev) => {
        const next = new Set(prev);

        next.delete(id);

        return next;
      });
    }
  };

  return (
    <Modal show={show} onClose={handleClose} title="Notifikasi" type="slide-over" maxWidth="md">
      <div
        className="
          -mx-4 -my-6 sm:-mx-6
          bg-white text-slate-800

          dark:bg-slate-900
          dark:text-slate-100
        "
      >
        {/* TAB NAVIGATION */}
        <div
          className="
            sticky top-0 z-10
            flex items-center gap-5
            border-b border-slate-200
            bg-white px-5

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
                    font-medium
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
                    font-medium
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

        {/* DAFTAR NOTIFIKASI */}
        <div className="pb-4">
          {isLoading ? (
            /* LOADING STATE */
            <div className="px-6 py-16 text-center">
              <p className="text-sm text-slate-500 dark:text-slate-400">Memuat notifikasi...</p>
            </div>
          ) : error ? (
            /* ERROR STATE */
            <div className="px-6 py-16 text-center">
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

                    <span
                      className="
                        text-[11px]
                        text-slate-500
                        dark:text-slate-400
                      "
                    >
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
            <div
              className="
                flex flex-col items-center
                justify-center px-6 py-16
                text-center
              "
            >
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
      </div>
    </Modal>
  );
}
