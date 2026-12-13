import { useState } from "react";
import { Tag } from "lucide-react";

import Modal from "@/components/ui/ui-template/Modal";
import Dropdown from "@/components/ui/ui-template/Dropdown";
import Button from "@/components/ui/ui-template/Button";
import TextArea from "@/components/ui/ui-template/TextArea";

interface EscalationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: EscalationFormData) => void;
}

export interface EscalationFormData {
  destination: "Manajemen" | "Vendor" | "Tim Terkait";
  notes: string;
}

const destinationOptions = ["Manajemen", "Vendor", "Tim Terkait"];

const EscalationModal = ({ isOpen, onClose, onSave }: EscalationModalProps) => {
  const [destination, setDestination] = useState<"Manajemen" | "Vendor" | "Tim Terkait" | "">("");

  const [notes, setNotes] = useState("");

  const [destinationError, setDestinationError] = useState("");
  const [notesError, setNotesError] = useState("");

  const handleSave = () => {
    let hasError = false;

    if (!destination) {
      setDestinationError("Tujuan eskalasi wajib dipilih.");
      hasError = true;
    } else {
      setDestinationError("");
    }

    if (!notes.trim()) {
      setNotesError("Catatan eskalasi wajib diisi.");
      hasError = true;
    } else {
      setNotesError("");
    }

    if (hasError || !destination) return;

    onSave({
      destination,
      notes: notes.trim(),
    });
  };

  const handleClose = () => {
    setDestination("");
    setNotes("");
    setDestinationError("");
    setNotesError("");

    onClose();
  };

  return (
    <Modal
      show={isOpen}
      onClose={handleClose}
      closeable
      showHeader
      title="Eskalasi Tiket"
      icon={<Tag size={18} className="text-primary-600 dark:text-blue-400" />}
      maxWidth="xl"
    >
      <div className="space-y-5">
        {/* ======================================
            TUJUAN ESKALASI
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
            Tujuan Eskalasi
            <span className="ml-0.5 text-red-500 dark:text-red-400">*</span>
          </label>

          <Dropdown
            value={destination}
            options={destinationOptions}
            onChange={(value) => {
              setDestination(value as EscalationFormData["destination"]);
              setDestinationError("");
            }}
            placeholder="Pilih tujuan eskalasi"
            error={destinationError}
            className="w-full"
          />
        </div>

        {/* ======================================
            CATATAN ESKALASI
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
            Catatan Eskalasi
            <span className="ml-0.5 text-red-500 dark:text-red-400">*</span>
          </label>

          <TextArea
            value={notes}
            onChange={(event) => {
              setNotes(event.target.value);
              setNotesError("");
            }}
            placeholder="Tuliskan alasan atau catatan eskalasi..."
            rows={4}
            error={notesError}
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
          label="Kirim Eskalasi"
          variant="primary"
          size="sm"
          className="w-full"
          onClick={handleSave}
        />
      </div>
    </Modal>
  );
};

export default EscalationModal;
