import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import type { DashboardReminderItem } from "../../types/dashboard.types";
import { notificationService } from "@/features/notification/services/notificationService";
import { notifyNotificationUpdated } from "@/features/notification/utils/notificationEvents";

interface ReminderWidgetProps {
  initialReminders: DashboardReminderItem[];
}

export default function ReminderWidget({ initialReminders }: ReminderWidgetProps) {
  const navigate = useNavigate();
  const [readItemIds, setReadItemIds] = useState<Set<string>>(new Set());
  const [isMarking, setIsMarking] = useState<boolean>(false);

  const reminders = useMemo(() => {
    return initialReminders.map((r) => ({
      ...r,
      isRead: r.isRead || readItemIds.has(r.id),
    }));
  }, [initialReminders, readItemIds]);

  const hasUnread = reminders.some((r) => !r.isRead);

  const handleMarkAllAsRead = async () => {
    const unreadItems = reminders.filter((r) => !r.isRead);
    if (unreadItems.length === 0 || isMarking) return;

    setIsMarking(true);
    setReadItemIds((prev) => new Set([...prev, ...unreadItems.map((r) => r.id)]));

    try {
      await notificationService.markAllAsRead();
      notifyNotificationUpdated();
    } catch {
      // Fallback jika endpoint read-all tidak tersedia
      await Promise.allSettled(unreadItems.map((r) => notificationService.markAsRead(r.id)));
      notifyNotificationUpdated();
    } finally {
      setIsMarking(false);
    }
  };

  const handleItemClick = async (item: DashboardReminderItem) => {
    if (!item.isRead && !readItemIds.has(item.id)) {
      setReadItemIds((prev) => new Set([...prev, item.id]));
      try {
        await notificationService.markAsRead(item.id);
        notifyNotificationUpdated();
      } catch (err) {
        console.warn("Gagal menandai notifikasi dibaca:", err);
      }
    }

    if (item.link) {
      navigate(item.link);
    }
  };

  const isEmpty = reminders.length === 0;

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-gray-100 bg-white p-5 md:p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-gray-800 dark:text-slate-100">Pengingat</h2>
          <p className="mt-0.5 text-xs text-gray-400 dark:text-slate-500">
            Notifikasi terbaru untuk Anda
          </p>
        </div>

        {!isEmpty && hasUnread && (
          <button
            type="button"
            disabled={isMarking}
            onClick={handleMarkAllAsRead}
            className="text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 transition-colors disabled:opacity-50 cursor-pointer"
          >
            {isMarking ? "Menandai..." : "Tandai semua dibaca"}
          </button>
        )}
      </div>

      <div className="mt-4 flex-1">
        {isEmpty ? (
          <div className="flex min-h-[160px] w-full items-center justify-center rounded-xl bg-gray-50/60 dark:bg-slate-800/30">
            <p className="text-xs text-gray-400 dark:text-slate-500">
              Tidak ada notifikasi terbaru
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {reminders.map((item) => (
              <div
                key={item.id}
                onClick={() => handleItemClick(item)}
                className={`flex flex-col justify-between rounded-xl border p-3.5 transition-colors cursor-pointer ${
                  item.isRead
                    ? "border-gray-100 bg-white opacity-70 dark:border-slate-800 dark:bg-slate-900"
                    : "border-blue-100 bg-blue-50/30 hover:border-blue-200 dark:border-blue-900/40 dark:bg-slate-800/60"
                }`}
              >
                <div className="flex items-start gap-2">
                  <span
                    className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                      item.isRead ? "bg-gray-300 dark:bg-slate-600" : "bg-blue-600 dark:bg-blue-400"
                    }`}
                  />
                  <div className="min-w-0">
                    <p
                      className={`text-xs leading-snug ${
                        item.isRead
                          ? "font-medium text-gray-600 dark:text-slate-300"
                          : "font-semibold text-gray-900 dark:text-slate-100"
                      }`}
                    >
                      {item.title}
                    </p>
                    {item.subtitle && (
                      <p className="mt-0.5 text-[11px] text-gray-500 dark:text-slate-400 line-clamp-1">
                        {item.subtitle}
                      </p>
                    )}
                  </div>
                </div>

                <p className="mt-1 pl-3.5 text-[11px] text-gray-400 dark:text-slate-400">
                  {item.timeAgo}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
