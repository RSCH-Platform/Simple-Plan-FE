import { IconInfoCircle } from "@tabler/icons-react";
import type { RestoreRecord } from "../types/backup.types";
import RestoreCardMobile from "./RestoreCardMobile";
interface Props {
  items: RestoreRecord[];
  onOpenDetail: (id: number) => void;
}
export default function RestoreMobileList({ items, onOpenDetail }: Props) {
  if (items.length === 0)
    return (
      <div className="flex min-h-[65dvh] items-center justify-center px-4">
        <div className="flex items-center justify-center gap-2 text-text-secondary">
          <IconInfoCircle size={18} strokeWidth={1.8} className="shrink-0" />
          <p className="text-xs font-normal">Data pemulihan tidak ditemukan!</p>
        </div>
      </div>
    );
  return (
    <div className="space-y-2">
      {items.map((item) => (
        <RestoreCardMobile key={item.id} item={item} onOpenDetail={onOpenDetail} />
      ))}
    </div>
  );
}
