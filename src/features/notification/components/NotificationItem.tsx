import { IconChevronDown, IconExternalLink } from "@tabler/icons-react";

import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

import type { Notification } from "../types/notification.types";

interface NotificationItemProps {
  notification: Notification;
  onRead: (id: string) => void;
  expanded: boolean;
  onToggleExpanded: (id: string, expanded: boolean) => void;
}

export default function NotificationItem({
  notification,
  onRead,
  expanded,
  onToggleExpanded,
}: NotificationItemProps) {
  const isUnread = !notification.isRead;

  const handleClick = () => {
    const nextExpanded = !expanded;

    onToggleExpanded(notification.id, nextExpanded);

    if (nextExpanded && isUnread) {
      onRead(notification.id);
    }
  };

  return (
    <div
      className={cn(
        `
          mx-3 my-2 overflow-hidden
          rounded-xl border
          transition-colors duration-200
        `,

        // NOTIFIKASI BELUM DIBACA
        isUnread
          ? `
            border-slate-200
            bg-primary-50

            dark:border-slate-700
            dark:bg-slate-800
          `
          : // NOTIFIKASI SUDAH DIBACA
            `
            border-slate-200
            bg-white

            dark:border-slate-700/70
            dark:bg-slate-900
          `,
      )}
    >
      {/* =====================================
          HEADER NOTIFIKASI
      ===================================== */}

      <button
        type="button"
        onClick={handleClick}
        aria-expanded={expanded}
        className={cn(
          `
            flex w-full items-start gap-2
            px-4 py-3 text-left
            transition-colors duration-150

            focus-visible:outline-none
            focus-visible:ring-2
            focus-visible:ring-inset
            focus-visible:ring-slate-400/30
          `,

          isUnread
            ? `
              hover:bg-primary-50
              active:bg-blue-100/60

              dark:hover:bg-slate-700/50
              dark:active:bg-slate-700
            `
            : `
              hover:bg-slate-50
              active:bg-slate-100

              dark:hover:bg-slate-800/60
              dark:active:bg-slate-800
            `,
        )}
      >
        {/* TITIK STATUS */}
        <div className="flex w-3 shrink-0 justify-center pt-1.5">
          {isUnread && (
            <span
              className="
                h-2.5 w-2.5 rounded-full
                bg-primary-600

                dark:bg-blue-400
              "
            />
          )}
        </div>

        {/* JUDUL DAN TANGGAL */}
        <div className="min-w-0 flex-1">
          <p
            className={cn(
              `
                text-xs leading-5
                wrap-break-word
              `,

              isUnread
                ? `
                  font-semibold
                  text-slate-800

                  dark:text-slate-100
                `
                : `
                  font-medium
                  text-slate-700

                  dark:text-slate-300
                `,
            )}
          >
            {notification.title}
          </p>

          <p
            className="
              mt-1 text-xs
              text-slate-500

              dark:text-slate-400
            "
          >
            {notification.createdAt}
          </p>
        </div>

        {/* CHEVRON */}
        <IconChevronDown
          size={19}
          stroke={1.8}
          className={cn(
            `
              mt-1 shrink-0
              text-slate-500

              transition-transform duration-200

              dark:text-slate-400
            `,

            expanded && "rotate-180",
          )}
        />
      </button>

      {/* =====================================
          DETAIL NOTIFIKASI
      ===================================== */}

      {expanded && (
        <div className="pb-3 pl-9 pr-4">
          <div
            className="
              rounded-lg
              border border-slate-200
              bg-slate-50
              p-3

              dark:border-slate-700
              dark:bg-slate-800/70
            "
          >
            {/* PESAN NOTIFIKASI */}
            <p
              className="
                whitespace-pre-line
                wrap-break-word
                text-xs leading-relaxed
                text-slate-600

                dark:text-slate-300
              "
            >
              {notification.message}
            </p>

            {/* LINK HALAMAN NOTIFIKASI */}
            {notification.url && (
              <Link
                to={notification.url}
                className="
                  mt-3 flex items-center gap-2
                  rounded-lg
                  border border-slate-200
                  bg-primary-50

                  px-3 py-2.5
                  text-xs font-medium
                  text-primary-600

                  transition-colors duration-150

                  hover:border-slate-300
                  hover:bg-blue-100/60

                  focus-visible:outline-none
                  focus-visible:ring-2
                  focus-visible:ring-slate-400/30

                  dark:border-slate-600
                  dark:bg-slate-700/60
                  dark:text-blue-300
                  dark:hover:border-slate-500
                  dark:hover:bg-slate-700
                "
              >
                <IconExternalLink size={17} stroke={1.8} className="shrink-0" />

                <span>Buka halaman terkait</span>
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
