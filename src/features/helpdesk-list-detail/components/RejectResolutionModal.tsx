import { useState } from "react";
import { Tag } from "lucide-react";

import Modal from "@/components/ui/ui-template/Modal";
import Button from "@/components/ui/ui-template/Button";
import TextArea from "@/components/ui/ui-template/TextArea";

interface RejectResolutionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (reason: string) => void;
}

const RejectResolutionModal = ({ isOpen, onClose, onSave }: RejectResolutionModalProps) => {
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState("");

  const handleSave = () => {
    if (!reason.trim()) {
      setReasonError("Keterangan kendala wajib diisi.");
      return;
    }

    setReasonError("");

    onSave(reason.trim());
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
      title="Keterangan Kendala"
      icon={<Tag size={18} className="text-primary-600 dark:text-blue-400" />}
      maxWidth="xl"
    >
      <div className="space-y-5">
        {/* ======================================
            KETERANGAN KENDALA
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
            Keterangan Kendala
            <span className="ml-0.5 text-red-500 dark:text-red-400">*</span>
          </label>

          <TextArea
            value={reason}
            onChange={(event) => {
              setReason(event.target.value);
              setReasonError("");
            }}
            placeholder="Tuliskan kendala atau alasan penolakan penyelesaian tiket..."
            rows={3}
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
          label="Tolak Penyelesaian"
          variant="primary"
          size="sm"
          className="w-full"
          onClick={handleSave}
        />
      </div>
    </Modal>
  );
};

export default RejectResolutionModal;
