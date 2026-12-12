import { IconEye } from "@tabler/icons-react";
import type { RestoreRecord } from "../types/backup.types";
import BackupStatusBadge from "./BackupStatusBadge";
import { formatDate, getFileName } from "../utils/restoreHistoryUtils";

interface Props {
  item: RestoreRecord;
  onOpenDetail: (id: number) => void;
}
export default function RestoreCardMobile({ item, onOpenDetail }: Props) {
  const date = formatDate(item.started_at ?? item.created_at);
  return (
    <article className="overflow-hidden rounded-xl border border-slate-200 border-l-[3px] border-l-primary-600 bg-table-card dark:border-slate-700 dark:border-l-primary-500">
      <div className="space-y-3 p-3">
        <div className="flex items-start justify-between gap-2">
          <h3 className="min-w-0 flex-1 break-all text-sm font-medium text-text-secondary">
            {getFileName(item)}
          </h3>
          <div className="shrink-0">
            <BackupStatusBadge status={item.status} mode="restore" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-x-3 gap-y-3 rounded-lg bg-slate-100/80 p-3 dark:bg-slate-700/60">
          <div className="min-w-0 space-y-1">
            <p className="text-xs text-slate-400">Waktu Pemulihan</p>
            <p className="text-xs font-medium text-text-secondary">
              {date === "-" ? date : `${date} WIB`}
            </p>
          </div>
          <div className="min-w-0 space-y-1">
            <p className="text-xs text-slate-400">Status Rollback</p>
            {item.rollback_status ? (
              <BackupStatusBadge status={item.rollback_status} mode="rollback" />
            ) : (
              <p className="text-xs font-medium text-text-secondary">-</p>
            )}
          </div>
          <div className="min-w-0 space-y-1">
            <p className="text-xs text-slate-400">Dilakukan Oleh</p>
            <p className="wrap-break-word text-xs font-medium text-text-secondary">
              {item.performed_by?.name ?? "-"}
            </p>
          </div>
        </div>
      </div>
      <div className="flex items-center justify-end gap-2 border-t border-slate-100 px-3 py-2 dark:border-slate-700">
        <button
          type="button"
          onClick={() => onOpenDetail(item.id)}
          className="inline-flex min-h-8 items-center justify-center gap-1.5 rounded-full bg-slate-100 px-3 text-xs font-medium text-slate-600 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
        >
          <IconEye size={13} strokeWidth={1.8} /> Lihat Detail
        </button>
      </div>
    </article>
  );
}
