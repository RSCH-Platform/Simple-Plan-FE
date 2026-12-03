import React from "react";
import { Download, FileText, ImageIcon, Loader2 } from "lucide-react";
import { cn } from "../../lib/utils";

export interface AttachmentCardProps {
  name: string;
  size: string;
  url?: string;
  icon?: "image" | "document";
  isLoading?: boolean;
  onPreview?: () => void;
  onDownload?: () => void;
  className?: string;
}

export const AttachmentCard: React.FC<AttachmentCardProps> = ({
  name,
  size,
  url = "#",
  icon = "image",
  isLoading = false,
  onPreview,
  onDownload,
  className,
}) => {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-2 p-2.5 rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-slate-50/60 dark:bg-slate-900/40",
        className,
      )}
    >
      <div
        onClick={onPreview}
        role={onPreview ? "button" : undefined}
        tabIndex={onPreview ? 0 : undefined}
        onKeyDown={(e) => {
          if (onPreview && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            onPreview();
          }
        }}
        title={onPreview ? "Klik untuk melihat pratinjau" : undefined}
        className={cn(
          "flex items-center gap-2.5 min-w-0 flex-1",
          onPreview && "cursor-pointer group",
        )}
      >
        <div className="w-9 h-9 rounded-lg bg-[#003178] dark:bg-blue-900 flex items-center justify-center text-white shrink-0 shadow-xs">
          {icon === "document" ? (
            <FileText className="w-4 h-4" />
          ) : (
            <ImageIcon className="w-4 h-4" />
          )}
        </div>
        <div className="min-w-0">
          <p
            className={cn(
              "text-xs font-semibold text-slate-800 dark:text-slate-200 truncate",
              onPreview && "group-hover:text-blue-600 dark:group-hover:text-blue-400 transition",
            )}
          >
            {name}
          </p>
          <span className="text-[10px] text-slate-400">{size}</span>
        </div>
      </div>

      <a
        href={url}
        onClick={(e) => {
          e.stopPropagation();
          if (onDownload) {
            e.preventDefault();
            if (!isLoading) {
              onDownload();
            }
          }
        }}
        download={name}
        aria-disabled={isLoading}
        className={cn(
          "p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg hover:bg-slate-200/60 dark:hover:bg-slate-800 transition shrink-0",
          isLoading ? "opacity-50 cursor-wait" : "cursor-pointer",
        )}
        title="Unduh Lampiran"
      >
        {isLoading ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <Download className="w-4 h-4" />
        )}
      </a>
    </div>
  );
};

export default AttachmentCard;
