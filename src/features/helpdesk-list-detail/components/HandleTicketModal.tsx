import { useState } from "react";
import { Image as ImageIcon } from "lucide-react";

import Modal from "@/components/ui/ui-template/Modal";
import Button from "@/components/ui/ui-template/Button";
import TextArea from "@/components/ui/ui-template/TextArea";
import FileUpload from "@/components/ui/ui-template/FileUploader";
import DateInput from "@/components/ui/ui-template/DateInput";
import { useToast } from "@/components/ui/ui-template/UseToast";

interface HandleTicketModalProps {
  isOpen: boolean;
  ticketId: string;
  startedAtFromDb: string | null;
  onClose: () => void;
  onSave: (data: HandleTicketFormData) => void | Promise<void>;
  isSaving?: boolean;
}

export interface HandleTicketFormData {
  status: "terselesaikan";
  startedAt: string;
  completedAt: string;
  notes: string;
  photo: File | null;
}

const toDateTimeLocalValue = (dateString: string) => {
  const date = new Date(dateString);

  if (Number.isNaN(date.getTime())) return "";

  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);

  return localDate.toISOString().slice(0, 16);
};

const HandleTicketModal = (props: HandleTicketModalProps) => {
  const { isOpen, ticketId, startedAtFromDb } = props;

  if (!isOpen) return null;

  return <HandleTicketModalContent key={`${ticketId}-${startedAtFromDb ?? ""}`} {...props} />;
};

const HandleTicketModalContent = ({
  startedAtFromDb,
  onClose,
  onSave,
  isSaving = false,
}: HandleTicketModalProps) => {
  const { showToast } = useToast();

  const formatted = startedAtFromDb ? toDateTimeLocalValue(startedAtFromDb) : "";

  const [startedAt] = useState(formatted);
  const [completedAt, setCompletedAt] = useState("");
  const [notes, setNotes] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);

  const [startedAtError, setStartedAtError] = useState(
    formatted ? "" : "Waktu mulai SLA belum tersedia di data tiket.",
  );

  const [completedAtError, setCompletedAtError] = useState("");
  const [notesError, setNotesError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // ==========================================
  // SAVE HANDLING
  // ==========================================

  const handleSave = async () => {
    if (isSubmitting || isSaving) return;

    let hasError = false;

    if (!startedAt) {
      setStartedAtError("Waktu mulai perbaikan wajib diisi.");
      hasError = true;
    } else {
      setStartedAtError("");
    }

    if (!completedAt) {
      setCompletedAtError("Waktu selesai perbaikan wajib diisi.");
      hasError = true;
    } else {
      setCompletedAtError("");
    }

    if (!notes.trim()) {
      setNotesError("Catatan penanganan wajib diisi.");
      hasError = true;
    } else {
      setNotesError("");
    }

    if (
      startedAt &&
      completedAt &&
      new Date(completedAt).getTime() < new Date(startedAt).getTime()
    ) {
      setCompletedAtError("Waktu selesai harus sama dengan atau setelah waktu mulai.");

      hasError = true;
    }

    if (hasError) return;

    try {
      setIsSubmitting(true);

      await onSave({
        status: "terselesaikan",
        startedAt,
        completedAt,
        notes: notes.trim(),
        photo,
      });
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : "Gagal menyimpan penanganan tiket.",
        "error",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // ==========================================
  // CLOSE MODAL
  // ==========================================

  const handleClose = () => {
    if (isSubmitting || isSaving) return;

    onClose();
  };

  return (
    <Modal
      show
      onClose={handleClose}
      closeable={!isSubmitting && !isSaving}
      showHeader
      title="Catatan Penanganan"
      icon={<ImageIcon size={18} className="text-primary-600 dark:text-blue-400" />}
      maxWidth="xl"
    >
      <div className="space-y-5">
        {/* ======================================
            WAKTU PERBAIKAN
        ====================================== */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {/* WAKTU MULAI */}
          <div>
            <label
              className="
                mb-2 block
                text-xs font-semibold
                text-slate-700
                dark:text-slate-200
              "
            >
              Waktu Mulai Perbaikan
            </label>

            <DateInput
              variant="datetime"
              value={startedAt}
              disabled
              required
              error={startedAtError}
            />
          </div>

          {/* WAKTU SELESAI */}
          <div>
            <label
              className="
                mb-2 block
                text-xs font-semibold
                text-slate-700
                dark:text-slate-200
              "
            >
              Waktu Selesai Perbaikan
              <span className="ml-0.5 text-red-500 dark:text-red-400">*</span>
            </label>

            <DateInput
              variant="datetime"
              value={completedAt}
              onChange={(value) => {
                setCompletedAt(value);
                setCompletedAtError("");
              }}
              required
              error={completedAtError}
            />
          </div>
        </div>

        {/* ======================================
            CATATAN PENANGANAN
        ====================================== */}
        <div>
          <label
            className="
              mb-2 block
              text-xs font-semibold
              text-slate-700
              dark:text-slate-200
            "
          >
            Catatan Penanganan
            <span className="ml-0.5 text-red-500 dark:text-red-400">*</span>
          </label>

          <TextArea
            value={notes}
            onChange={(event) => {
              setNotes(event.target.value);
              setNotesError("");
            }}
            placeholder="Tuliskan catatan penanganan tiket..."
            rows={3}
            error={notesError}
          />
        </div>

        {/* ======================================
            FOTO HASIL PERBAIKAN
        ====================================== */}
        <div>
          <label
            className="
              mb-2 block
              text-xs font-semibold
              text-slate-700
              dark:text-slate-200
            "
          >
            Foto Hasil Perbaikan
            <span
              className="
                ml-1
                text-[11px]
                font-normal
                text-slate-500
                dark:text-slate-400
              "
            >
              (Bukti Selesai)
            </span>
          </label>

          <FileUpload
            value={photo}
            onChange={setPhoto}
            accept=".jpg,.jpeg,.png"
            maxSize={5 * 1024 * 1024}
            title="Tarik & lepas foto di sini, atau"
            actionText="Pilih Foto"
            description="Format: JPG, JPEG, atau PNG (Maks. 5MB)"
          />
        </div>
      </div>

      {/* ======================================
          FOOTER
      ====================================== */}
      <div
        className="
          mt-6
          w-full
          border-t border-slate-200
          pt-4
          dark:border-slate-700
        "
      >
        <Button
          type="button"
          label={isSubmitting || isSaving ? "Mengirim..." : "Kirim"}
          variant="primary"
          size="sm"
          className="w-full"
          onClick={handleSave}
          disabled={isSubmitting || isSaving}
        />
      </div>
    </Modal>
  );
};

export default HandleTicketModal;
