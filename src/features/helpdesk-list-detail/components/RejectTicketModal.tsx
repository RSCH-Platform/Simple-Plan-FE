import { useState } from "react";
import { AlertTriangle } from "lucide-react";

import Modal from "@/components/ui/ui-template/Modal";
import Button from "@/components/ui/ui-template/Button";
import TextArea from "@/components/ui/ui-template/TextArea";

interface RejectTicketModalProps {
  isOpen: boolean;
  ticketCode?: string;
  onClose: () => void;
  onConfirmReject: (reason: string) => void;
}

const RejectTicketModal = ({
  isOpen,
  ticketCode = "-",
  onClose,
  onConfirmReject,
}: RejectTicketModalProps) => {
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState("");

  const handleSubmit = () => {
    if (!reason.trim()) {
      setReasonError("Alasan penolakan tidak boleh kosong.");
      return;
    }

    setReasonError("");

    onConfirmReject(reason.trim());
  };

  const handleClose = () => {
    setReason("");
    setReasonError("");
    onClose();
  };

  return (
    <Modal
      show={isOpen}
      onClose={handleClose}
      closeable
      showHeader
      title={
        <div className="flex flex-col">
          <span className="text-sm font-semibold text-text-title">Tolak Tiket</span>

          <span
            className="
              mt-0.5
              text-[11px] font-medium
              text-slate-500
              dark:text-slate-400
            "
          >
            #{ticketCode}
          </span>
        </div>
      }
      icon={
        <div
          className="
            flex
            h-9 w-9
            shrink-0
            items-center
            justify-center
            rounded-lg
            border border-rose-200
            bg-rose-50
            text-rose-600
            dark:border-rose-500/30
            dark:bg-rose-500/15
            dark:text-rose-400
          "
        >
          <AlertTriangle size={18} strokeWidth={2} />
        </div>
      }
      maxWidth="md"
    >
      <div className="space-y-5">
        {/* ======================================
            ALASAN PENOLAKAN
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
            Alasan Penolakan
            <span className="ml-0.5 text-rose-500 dark:text-rose-400">*</span>
          </label>

          <TextArea
            value={reason}
            onChange={(event) => {
              setReason(event.target.value);
              setReasonError("");
            }}
            placeholder="Tuliskan alasan penolakan tiket secara jelas..."
            rows={4}
            error={reasonError}
          />
        </div>
      </div>

      {/* ======================================
          FOOTER
      ====================================== */}
      <div
        className="
          mt-6
          grid w-full grid-cols-2 gap-3
          border-t border-slate-200
          pt-4
          dark:border-slate-700
        "
      >
        <Button
          type="button"
          label="Batal"
          variant="secondary"
          size="sm"
          className="w-full"
          onClick={handleClose}
        />

        <Button
          type="button"
          label="Tolak Tiket"
          variant="danger"
          size="sm"
          className="w-full"
          onClick={handleSubmit}
        />
      </div>
    </Modal>
  );
};

export default RejectTicketModal;
