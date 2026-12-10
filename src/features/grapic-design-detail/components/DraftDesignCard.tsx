import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

import DetailField from "./DetailField";
import FileAttachment from "./FileAttachment";

import type { GraphicDesignDetail } from "../types/graphicDesignDetail.types";

type Draft = NonNullable<GraphicDesignDetail["draft"]>;
type DraftFile = NonNullable<Draft["file"]>;

export interface DraftHistoryItem {
  id: string;
  number: number;
  date: string;
  notes: string;
  file?: DraftFile | null;
  revisionNote?: string | null;
}

interface DraftDesignCardProps {
  draft: Draft;
  revisionNote?: string | null;
  draftNumber?: number;
  history?: DraftHistoryItem[];
}

interface DraftItemProps {
  number: number;
  date: string;
  notes: string;
  file?: DraftFile | null;
  revisionNote?: string | null;
  isLatest?: boolean;
}

function DraftItem({ number, date, notes, file, revisionNote, isLatest = false }: DraftItemProps) {
  return (
    <div
      className="
        min-w-0
        rounded-md
        border border-slate-200
        bg-slate-50/70
        p-3
        dark:border-slate-700
        dark:bg-slate-800/40
        sm:rounded-lg sm:p-5
      "
    >
      {/* DRAFT HEADER */}
      <div className="mb-3 flex flex-wrap items-center gap-2 sm:mb-4">
        <h3 className="text-xs font-medium text-text-title sm:text-sm">Draft {number}</h3>

        {isLatest && (
          <span
            className="
              rounded-full
              border border-slate-200
              bg-slate-100
              px-2.5 py-0.5
              text-[10px]
              font-normal
              text-text-secondary
              dark:border-slate-600
              dark:bg-slate-700
              sm:font-medium
            "
          >
            Terbaru
          </span>
        )}
      </div>

      {/* DRAFT INFORMATION */}
      <dl className="space-y-3">
        <DetailField label="Tanggal Draft">{date || "-"}</DetailField>

        <DetailField label="Catatan Draft">
          <p
            className="
              max-w-3xl
              whitespace-pre-wrap
              wrap-break-word
              font-normal
              leading-relaxed
              sm:font-medium
            "
          >
            {notes || "-"}
          </p>
        </DetailField>

        <DetailField label="File Draft">
          {file ? <FileAttachment file={file} /> : <span className="text-text-secondary">-</span>}
        </DetailField>

        {/* CATATAN REVISI */}
        {revisionNote?.trim() && (
          <div
            className="
              mt-3
              border-t border-slate-200
              pt-3
              dark:border-slate-700
              sm:mt-4 sm:pt-4
            "
          >
            <DetailField label="Catatan Revisi">
              <p
                className="
                  whitespace-pre-wrap
                  wrap-break-word
                  font-normal
                  leading-relaxed
                  sm:font-medium
                "
              >
                {revisionNote}
              </p>
            </DetailField>
          </div>
        )}
      </dl>
    </div>
  );
}

export default function DraftDesignCard({
  draft,
  revisionNote,
  draftNumber,
  history = [],
}: DraftDesignCardProps) {
  const [showHistory, setShowHistory] = useState(false);

  const sortedHistory = [...history].sort((a, b) => b.number - a.number);

  const latestNumber =
    draftNumber ??
    (sortedHistory.length > 0 ? Math.max(...sortedHistory.map((item) => item.number)) + 1 : 1);

  return (
    <div className="min-w-0 space-y-3 sm:space-y-4">
      {/* DRAFT TERBARU */}
      <DraftItem
        number={latestNumber}
        date={draft.date}
        notes={draft.notes}
        file={draft.file}
        revisionNote={revisionNote}
        isLatest
      />

      {/* RIWAYAT DRAFT */}
      {showHistory && sortedHistory.length > 0 && (
        <div className="space-y-3">
          <h4 className="text-xs font-medium text-text-secondary">Riwayat sebelumnya</h4>

          <div
            className="
              relative
              ml-1
              space-y-3
              border-l border-slate-200
              pl-3
              dark:border-slate-700
              sm:ml-2 sm:pl-5
            "
          >
            {sortedHistory.map((item) => (
              <div key={item.id} className="relative">
                <span
                  className="
                    absolute
                    -left-4.25 top-4
                    h-2 w-2
                    rounded-full
                    border-2 border-white
                    bg-slate-400
                    dark:border-slate-900
                    sm:-left-6.5 sm:top-5
                    sm:h-2.5 sm:w-2.5
                  "
                />

                <DraftItem
                  number={item.number}
                  date={item.date}
                  notes={item.notes}
                  file={item.file}
                  revisionNote={item.revisionNote}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SHOW MORE / SHOW LESS */}
      {sortedHistory.length > 0 && (
        <button
          type="button"
          onClick={() => setShowHistory((prev) => !prev)}
          aria-expanded={showHistory}
          className="
            flex min-h-9 w-full
            items-center justify-center
            gap-1
            rounded-md
            border border-slate-200
            bg-white
            px-3 py-2
            text-[11px]
            text-text-secondary
            transition-colors
            hover:bg-slate-50
            dark:border-slate-700
            dark:bg-table-card
            dark:hover:bg-slate-800
            sm:text-xs
          "
        >
          {showHistory ? (
            <>
              <span>Show less</span>
              <ChevronUp size={14} strokeWidth={1.7} />
            </>
          ) : (
            <>
              <span>Tampilkan lebih banyak</span>
              <ChevronDown size={14} strokeWidth={1.7} />
            </>
          )}
        </button>
      )}
    </div>
  );
}
