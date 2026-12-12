import { useRef, useState } from "react";

import {
  IconAlertCircle,
  IconFile,
  IconFileTypeJpg,
  IconFileTypePdf,
  IconPhoto,
  IconUpload,
  IconX,
} from "@tabler/icons-react";

import { cn } from "@/lib/utils";

export interface FileUploadProps {
  value?: File | null;
  onChange: (file: File | null) => void;

  accept?: string;
  maxSize?: number;

  title?: string;
  actionText?: string;
  description?: string;

  error?: string;
  className?: string;
}

export default function FileUpload({
  value = null,
  onChange,
  accept = ".jpg,.jpeg,.png,.pdf",
  maxSize = 5 * 1024 * 1024,
  title = "Tarik & lepas file di sini, atau",
  actionText = "Pilih Dokumen",
  description = "Format: JPG, PNG, atau PDF (Maks. 5MB)",
  error,
  className,
}: FileUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState("");

  const hasError = Boolean(error || uploadError);

  // ==========================================
  // VALIDASI FILE
  // ==========================================

  const validateFile = (file: File) => {
    const extension = `.${file.name.split(".").pop()?.toLowerCase()}`;

    const allowedExtensions = accept.split(",").map((item) => item.trim().toLowerCase());

    if (!allowedExtensions.includes(extension)) {
      return "Format file tidak didukung.";
    }

    if (file.size > maxSize) {
      return `Ukuran file maksimal ${Math.round(maxSize / 1024 / 1024)}MB.`;
    }

    return null;
  };

  // ==========================================
  // HANDLE FILE
  // ==========================================

  const handleFile = (file?: File) => {
    if (!file) return;

    const validationError = validateFile(file);

    if (validationError) {
      setUploadError(validationError);
      onChange(null);
      return;
    }

    setUploadError("");
    onChange(file);
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);

    handleFile(event.dataTransfer.files?.[0]);
  };

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    handleFile(event.target.files?.[0]);

    // Reset input agar file yang sama bisa dipilih kembali.
    event.target.value = "";
  };

  const handleRemove = () => {
    setUploadError("");
    onChange(null);
  };

  // ==========================================
  // FILE ICON
  // ==========================================

  const getFileIcon = () => {
    if (!value) {
      return <IconPhoto size={24} />;
    }

    const extension = value.name.split(".").pop()?.toLowerCase();

    if (extension === "pdf") {
      return <IconFileTypePdf size={24} />;
    }

    if (extension === "jpg" || extension === "jpeg") {
      return <IconFileTypeJpg size={24} />;
    }

    return <IconFile size={24} />;
  };

  return (
    <div className={cn("w-full", className)}>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={handleInputChange}
        className="hidden"
      />

      {!value ? (
        /* ==========================================
           UPLOAD AREA
        ========================================== */

        <div
          role="button"
          tabIndex={0}
          aria-label={actionText}
          aria-invalid={hasError}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              inputRef.current?.click();
            }
          }}
          onDragOver={(event) => {
            event.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => {
            setIsDragging(false);
          }}
          onDrop={handleDrop}
          className={cn(
            `
              flex min-h-25 w-full cursor-pointer
              flex-col items-center justify-center
              rounded-lg border-2 border-dashed
              px-6 py-4 text-center
              transition-colors duration-200

              focus-visible:outline-none
              focus-visible:ring-2
              focus-visible:ring-slate-400/30
            `,

            hasError
              ? `
                border-red-400
                bg-red-50/50

                dark:border-red-500/70
                dark:bg-red-500/5
              `
              : isDragging
                ? `
                  border-primary-600
                  bg-primary-50

                  dark:border-blue-400
                  dark:bg-blue-500/10
                `
                : `
                  border-slate-300
                  bg-white
                  hover:border-slate-400
                  hover:bg-slate-50

                  dark:border-slate-600
                  dark:bg-slate-800
                  dark:hover:border-slate-400
                  dark:hover:bg-slate-700/60
                `,
          )}
        >
          {/* UPLOAD ICON */}
          <div
            className={cn(
              `
                mb-2 flex h-11 w-11
                items-center justify-center
                rounded-full
                transition-colors duration-200
              `,

              hasError
                ? `
                  bg-red-100 text-red-500

                  dark:bg-red-500/10
                  dark:text-red-400
                `
                : `
                  bg-primary-50
                  text-primary-600

                  dark:bg-slate-700
                  dark:text-blue-300
                `,
            )}
          >
            <IconUpload size={22} strokeWidth={1.7} />
          </div>

          {/* UPLOAD TITLE */}
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {title}{" "}
            <span
              className="
                font-semibold
                text-primary-600

                dark:text-blue-300
              "
            >
              {actionText}
            </span>
          </p>

          {/* UPLOAD DESCRIPTION */}
          <p
            className="
              mt-1 text-xs
              text-slate-500

              dark:text-slate-400
            "
          >
            {description}
          </p>
        </div>
      ) : (
        /* ==========================================
           SELECTED FILE
        ========================================== */

        <div
          className={cn(
            `
              flex items-center justify-between
              rounded-lg border
              bg-white px-4 py-3
              transition-colors duration-200

              dark:bg-slate-800
            `,

            hasError
              ? `
                border-red-400
                dark:border-red-500/70
              `
              : `
                border-slate-200
                dark:border-slate-600
              `,
          )}
        >
          <div className="flex min-w-0 items-center gap-3">
            {/* FILE ICON */}
            <div
              className="
                flex h-10 w-10 shrink-0
                items-center justify-center
                rounded-lg
                bg-primary-50
                text-primary-600

                dark:bg-slate-700
                dark:text-blue-300
              "
            >
              {getFileIcon()}
            </div>

            {/* FILE INFORMATION */}
            <div className="min-w-0">
              <p
                title={value.name}
                className="
                  truncate text-sm font-medium
                  text-slate-700

                  dark:text-slate-100
                "
              >
                {value.name}
              </p>

              <p
                className="
                  mt-0.5 text-xs
                  text-slate-500

                  dark:text-slate-400
                "
              >
                {(value.size / 1024 / 1024).toFixed(2)} MB
              </p>
            </div>
          </div>

          {/* REMOVE FILE */}
          <button
            type="button"
            onClick={handleRemove}
            aria-label="Hapus file"
            title="Hapus file"
            className="
              ml-4 flex shrink-0
              items-center justify-center
              rounded-md p-1.5

              text-slate-400
              transition-colors duration-150

              hover:bg-red-50
              hover:text-red-500
              active:bg-red-100

              focus-visible:outline-none
              focus-visible:ring-2
              focus-visible:ring-red-400/30

              dark:text-slate-400
              dark:hover:bg-red-500/10
              dark:hover:text-red-400
              dark:active:bg-red-500/20
            "
          >
            <IconX size={18} strokeWidth={1.8} />
          </button>
        </div>
      )}

      {/* ==========================================
         ERROR MESSAGE
      ========================================== */}

      {hasError && (
        <small
          role="alert"
          className="
            mt-2 flex items-center gap-1.5
            text-xs text-danger-500

            dark:text-red-400
          "
        >
          <IconAlertCircle size={14} strokeWidth={2} className="shrink-0" />

          <span>{error || uploadError}</span>
        </small>
      )}
    </div>
  );
}
