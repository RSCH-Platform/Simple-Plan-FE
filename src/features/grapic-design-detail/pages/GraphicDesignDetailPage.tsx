import { useEffect, useState } from "react";
import { ArrowLeft, Download } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";

import { useAuth } from "@/features/auth-login/context/AuthContext";
import Button from "@/components/ui/ui-template/Button";
import { useToast } from "@/components/ui/ui-template/UseToast";

import DetailSection from "../components/DetailSection";
import DetailField from "../components/DetailField";
import FileAttachment from "../components/FileAttachment";
import StatusBadge from "../components/StatusBadge";
import AssignmentCard from "../components/AssignmentCard";
import AssignDesignOfficerModal from "../components/AssignDesignOfficerModal";
import RejectDesignModal from "../components/RejectDesignModal";
import UploadDraftModal from "../components/UploadDraftModal";
import ApproveDraftModal from "../components/ApproveDraftModal";
import RequestRevisionModal from "../components/RequestRevisionModal";
import DraftDesignCard from "../components/DraftDesignCard";

import {
  getGraphicDesignDetail,
  getGraphicDesignFinalFile,
  assignGraphicDesign,
  rejectGraphicDesign,
  uploadGraphicDesignDraft,
  approveGraphicDesignDraft,
  requestGraphicDesignRevision,
} from "../services/graphicDesignDetail";

import type {
  DesignOfficer,
  DesignPriority,
  GraphicDesignDetail,
} from "../types/graphicDesignDetail.types";

export default function GraphicDesignDetailPage() {
  const navigate = useNavigate();
  const { designId } = useParams<{ designId: string }>();
  const { user } = useAuth();
  const { showToast } = useToast();

  const isSuperAdmin = user?.role === "super-admin";
  const isManagement = user?.role === "management" || user?.role === "manajemen";
  const graphicDesignListPath =
    isSuperAdmin || isManagement
      ? "/design-graphic/manage-requests"
      : "/design-graphic/my-requests";

  const [currentDesign, setCurrentDesign] = useState<GraphicDesignDetail | null>(null);
  const [loadedDesignId, setLoadedDesignId] = useState<string | null>(null);
  const isLoading = Boolean(designId) && loadedDesignId !== designId;
  const [error, setError] = useState<string | null>(null);

  const [isAssignmentMode, setIsAssignmentMode] = useState(false);
  const [priority, setPriority] = useState<DesignPriority | "">("");
  const [selectedOfficer, setSelectedOfficer] = useState<DesignOfficer | null>(null);
  const [priorityError, setPriorityError] = useState("");
  const [officerError, setOfficerError] = useState("");
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [isSavingAssignment, setIsSavingAssignment] = useState(false);

  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [isRejecting, setIsRejecting] = useState(false);

  const [isUploadDraftModalOpen, setIsUploadDraftModalOpen] = useState(false);
  const [isUploadingDraft, setIsUploadingDraft] = useState(false);

  const [isApproveModalOpen, setIsApproveModalOpen] = useState(false);
  const [isApproving, setIsApproving] = useState(false);

  const [isRevisionModalOpen, setIsRevisionModalOpen] = useState(false);
  const [isSendingRevision, setIsSendingRevision] = useState(false);

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate(graphicDesignListPath);
    }
  };

  useEffect(() => {
    if (!designId) return;

    let isMounted = true;

    const fetchDesignDetail = async () => {
      try {
        const data = await getGraphicDesignDetail(designId);

        if (!isMounted) {
          if (data.draft?.file?.url.startsWith("blob:")) {
            URL.revokeObjectURL(data.draft.file.url);
          }
          return;
        }

        setCurrentDesign(data);
        setError(null);

        setIsAssignmentMode(false);
        setPriority("");
        setSelectedOfficer(null);
        setPriorityError("");
        setOfficerError("");

        setIsAssignModalOpen(false);
        setIsRejectModalOpen(false);
        setIsUploadDraftModalOpen(false);
        setIsApproveModalOpen(false);
        setIsRevisionModalOpen(false);
      } catch (err) {
        if (!isMounted) return;

        console.error("Gagal mengambil detail request desain:", err);

        setCurrentDesign(null);

        setError(err instanceof Error ? err.message : "Gagal mengambil detail request desain.");
      } finally {
        if (isMounted) {
          setLoadedDesignId(designId);
        }
      }
    };

    void fetchDesignDetail();

    return () => {
      isMounted = false;
    };
  }, [designId]);

  const draftFileUrl = currentDesign?.draft?.file?.url;

  useEffect(() => {
    return () => {
      if (draftFileUrl?.startsWith("blob:")) {
        URL.revokeObjectURL(draftFileUrl);
      }
    };
  }, [draftFileUrl]);

  const isAssignedOfficer =
    !!user && !!currentDesign?.assignee && String(user.id) === String(currentDesign.assignee.id);

  const isRequester =
    !!user &&
    !!currentDesign &&
    currentDesign.requesterId != null &&
    String(user.id) === String(currentDesign.requesterId);

  const isNew = currentDesign?.status === "Baru";
  const isRejected = currentDesign?.status === "Ditolak";

  const isAssigned =
    currentDesign?.status === "Ditugaskan" ||
    currentDesign?.status === "Menunggu Persetujuan" ||
    currentDesign?.status === "Perlu Revisi" ||
    currentDesign?.status === "Selesai";

  const canManageRequest = isSuperAdmin && isNew;

  const canUploadDraft =
    isAssignedOfficer &&
    (currentDesign?.status === "Ditugaskan" || currentDesign?.status === "Perlu Revisi");

  const canReviewDraft = isRequester && currentDesign?.status === "Menunggu Persetujuan";

  const isCompleted = currentDesign?.status === "Selesai";

  const handleOpenAssignment = () => {
    if (!canManageRequest) return;

    setPriority("");
    setSelectedOfficer(null);
    setPriorityError("");
    setOfficerError("");
    setIsAssignmentMode(true);
  };

  const handlePriorityChange = (value: DesignPriority | "") => {
    setPriority(value);
    setPriorityError("");
  };

  const handleSelectOfficer = (officer: DesignOfficer) => {
    setSelectedOfficer(officer);
    setOfficerError("");
    setIsAssignModalOpen(false);
  };

  const handleSaveAssignment = async () => {
    if (!canManageRequest || !designId || isSavingAssignment) {
      return;
    }

    let hasError = false;

    if (!priority) {
      setPriorityError("Prioritas wajib diisi!");
      hasError = true;
    } else {
      setPriorityError("");
    }

    if (!selectedOfficer) {
      setOfficerError("Petugas wajib diisi!");
      hasError = true;
    } else {
      setOfficerError("");
    }

    if (hasError || !priority || !selectedOfficer) {
      return;
    }

    try {
      setIsSavingAssignment(true);

      const updatedDesign = await assignGraphicDesign(designId, {
        priority,
        officerId: selectedOfficer.id,
      });

      setCurrentDesign(updatedDesign);
      setIsAssignmentMode(false);
      setIsAssignModalOpen(false);

      setPriority("");
      setSelectedOfficer(null);
      setPriorityError("");
      setOfficerError("");

      showToast("Request desain berhasil ditugaskan!", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Gagal menugaskan request desain.", "error");
    } finally {
      setIsSavingAssignment(false);
    }
  };

  const handleRejectRequest = async (reason: string) => {
    if (!canManageRequest || !designId || isRejecting) {
      return;
    }

    try {
      setIsRejecting(true);

      const updatedDesign = await rejectGraphicDesign(designId, reason);

      setCurrentDesign(updatedDesign);
      setIsRejectModalOpen(false);
      setIsAssignmentMode(false);

      showToast("Request desain berhasil ditolak!", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Gagal menolak request desain.", "error");
    } finally {
      setIsRejecting(false);
    }
  };

  const handleUploadDraft = async (file: File, notes: string) => {
    if (!designId || !canUploadDraft || !user || isUploadingDraft) {
      return;
    }

    try {
      setIsUploadingDraft(true);

      const updatedDesign = await uploadGraphicDesignDraft(designId, {
        file,
        notes,
      });

      setCurrentDesign(updatedDesign);
      setIsUploadDraftModalOpen(false);

      showToast("Draft desain berhasil dikirim!", "success");
    } catch (err) {
      console.error("Gagal mengunggah draft desain:", err);

      showToast(err instanceof Error ? err.message : "Gagal mengunggah draft desain.", "error");
    } finally {
      setIsUploadingDraft(false);
    }
  };

  const handleApproveDraft = async () => {
    if (!designId || !canReviewDraft || !user || isApproving) {
      return;
    }

    try {
      setIsApproving(true);

      await approveGraphicDesignDraft(designId);

      const updatedDesign = await getGraphicDesignDetail(designId);

      setCurrentDesign(updatedDesign);
      setIsApproveModalOpen(false);

      showToast("Draft berhasil disetujui!", "success");
    } catch (err) {
      console.error("Gagal menyetujui draft:", err);

      showToast(err instanceof Error ? err.message : "Gagal menyetujui draft.", "error");
    } finally {
      setIsApproving(false);
    }
  };

  const handleRequestRevision = async (notes: string) => {
    if (!designId || !canReviewDraft || !user || isSendingRevision) {
      return;
    }

    try {
      setIsSendingRevision(true);

      await requestGraphicDesignRevision(designId, {
        notes,
      });

      const updatedDesign = await getGraphicDesignDetail(designId);

      setCurrentDesign(updatedDesign);
      setIsRevisionModalOpen(false);

      showToast("Revisi berhasil dikirim!", "success");
    } catch (err) {
      console.error("Gagal mengajukan revisi:", err);

      showToast(err instanceof Error ? err.message : "Gagal mengajukan revisi.", "error");
    } finally {
      setIsSendingRevision(false);
    }
  };

  const [isDownloadingFinal, setIsDownloadingFinal] = useState(false);

  const handleDownloadFinal = async () => {
    if (!isCompleted || !designId || isDownloadingFinal) return;
    setIsDownloadingFinal(true);
    try {
      const result = await getGraphicDesignFinalFile(designId);
      if (!result.final_file_url) throw new Error("File hasil final tidak tersedia.");
      const response = await fetch(result.final_file_url);
      if (!response.ok) throw new Error("Gagal mengambil file final dari penyimpanan.");
      const objectUrl = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = result.file.original_name;
      document.body.appendChild(link);
      link.click();
      link.remove();
      // Give the browser time to start the download before releasing the Blob.
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Gagal mengunduh file final.", "error");
    } finally {
      setIsDownloadingFinal(false);
    }
  };

  if (!designId) {
    return (
      <div className="flex min-h-full items-center justify-center bg-background p-6">
        <div className="text-center">
          <h1 className="text-sm font-semibold text-text-title">
            ID Request Desain Tidak Ditemukan
          </h1>

          <p className="mt-1 text-xs text-text-secondary">
            ID request desain tidak tersedia pada URL.
          </p>

          <Button
            label="Kembali ke Daftar Desain"
            variant="ghost"
            className="mt-4"
            onClick={handleBack}
          />
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex min-h-full items-center justify-center bg-background p-6">
        <div className="text-center">
          <div className="mx-auto mb-3 h-6 w-6 animate-spin rounded-full border-2 border-primary-600 border-t-transparent" />

          <h1 className="text-sm font-semibold text-text-title">Memuat detail request desain...</h1>
        </div>
      </div>
    );
  }

  if (!currentDesign) {
    return (
      <div className="flex min-h-full items-center justify-center bg-background p-6">
        <div className="text-center">
          <h1 className="text-sm font-semibold text-text-title">Request Desain Tidak Ditemukan</h1>

          <p className="mt-1 text-xs text-text-secondary">
            {error ?? "Data request desain tidak tersedia."}
          </p>

          <Button
            label="Kembali ke Daftar Desain"
            variant="ghost"
            className="mt-4"
            onClick={handleBack}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-background px-3 py-3 pb-8 sm:p-4 lg:p-5">
      <div className="mx-auto w-full min-w-0 max-w-350">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex items-center gap-2 rounded-md px-1 py-1.5 text-sm font-medium text-text-title transition-colors hover:text-primary-600"
          >
            <ArrowLeft size={18} strokeWidth={1.5} />

            <span>Detail Request Desain</span>
          </button>

          {isCompleted && (
            <Button
              type="button"
              label={isDownloadingFinal ? "Menyiapkan file..." : "Unduh Hasil Final"}
              disabled={isDownloadingFinal}
              icon={<Download size={16} strokeWidth={1.8} />}
              variant="primary"
              size="sm"
              onClick={handleDownloadFinal}
            />
          )}
        </div>

        <div className="space-y-3 sm:space-y-5">
          <DetailSection
            title={currentDesign.title}
            actions={
              <>
                {currentDesign.priority && (
                  <StatusBadge type="priority" value={currentDesign.priority} />
                )}

                <StatusBadge type="status" value={currentDesign.status} />
              </>
            }
          >
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-1 sm:gap-y-3">
              <div className="order-1">
                <DetailField label="Nomor Request">{currentDesign.requestNumber}</DetailField>
              </div>

              <div className="order-2">
                <DetailField label="Jenis Desain">{currentDesign.designType}</DetailField>
              </div>

              <div className="order-7 col-span-2 sm:order-3 sm:col-span-1">
                <DetailField label="Deskripsi Kebutuhan" fullWidth>
                  <p
                    className="
                      max-w-3xl
                      whitespace-pre-wrap
                      wrap-break-word
                      rounded-md
                      bg-slate-50/70
                      p-2.5
                      font-normal
                      leading-relaxed
                      dark:bg-slate-800/40
                      sm:bg-transparent
                      sm:p-0
                      sm:dark:bg-transparent
                    "
                  >
                    {currentDesign.description || "-"}
                  </p>
                </DetailField>
              </div>

              <div className="order-5 sm:order-4">
                <DetailField label="Tanggal Dibutuhkan">{currentDesign.requiredDate}</DetailField>
              </div>

              <div className="order-3 sm:order-5">
                <DetailField label="Nama Pemohon">{currentDesign.requesterName}</DetailField>
              </div>

              <div className="order-4 sm:order-6">
                <DetailField label="Unit">{currentDesign.unit}</DetailField>
              </div>

              <div className="order-6 sm:order-7">
                <DetailField label="Tanggal Request">{currentDesign.requestDate}</DetailField>
              </div>

              <div
                className={`
                  order-6 col-span-2 sm:order-8 sm:col-span-1
                  ${!isAssigned ? "sm:hidden" : ""}
                `}
              >
                <DetailField label="Petugas" fullWidth>
                  {currentDesign.assignee?.name || "-"}
                </DetailField>
              </div>

              <div className="order-8 col-span-2 sm:order-9 sm:col-span-1">
                <DetailField label="File Referensi" fullWidth>
                  {currentDesign.referenceFile ? (
                    <FileAttachment file={currentDesign.referenceFile} />
                  ) : (
                    <span className="text-text-secondary">-</span>
                  )}
                </DetailField>
              </div>
            </dl>
          </DetailSection>

          {canManageRequest && !isAssignmentMode && (
            <div className="flex flex-row gap-3">
              <Button
                label="Tolak"
                variant="secondary"
                className="flex-1 border-red-400 text-red-600 hover:bg-red-50"
                onClick={() => setIsRejectModalOpen(true)}
              />

              <Button
                label="Proses"
                variant="primary"
                className="flex-1"
                onClick={handleOpenAssignment}
              />
            </div>
          )}

          {canManageRequest && isAssignmentMode && (
            <AssignmentCard
              priority={priority}
              officer={selectedOfficer}
              priorityError={priorityError}
              officerError={officerError}
              isSaving={isSavingAssignment}
              onPriorityChange={handlePriorityChange}
              onOpenOfficerModal={() => setIsAssignModalOpen(true)}
              onSave={handleSaveAssignment}
            />
          )}

          {/* Draft Desain */}
          {isAssigned && (
            <DetailSection title="Draft Desain">
              {currentDesign.draft ? (
                <DraftDesignCard
                  draft={currentDesign.draft}
                  draftNumber={currentDesign.draftNumber}
                  history={currentDesign.history}
                  revisionNote={
                    currentDesign.status === "Perlu Revisi" ? currentDesign.revisionNote : undefined
                  }
                />
              ) : (
                <div className="flex min-h-28 items-center justify-center">
                  <p className="text-center text-sm text-text-secondary">
                    Draft desain belum tersedia
                  </p>
                </div>
              )}
            </DetailSection>
          )}

          {canUploadDraft && (
            <Button
              label="Unggah Draft"
              variant="primary"
              className="w-full"
              onClick={() => setIsUploadDraftModalOpen(true)}
            />
          )}

          {canReviewDraft && (
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button
                label="Ajukan Revisi"
                variant="secondary"
                className="flex-1 border-primary-600 text-primary-600 hover:bg-blue-50"
                onClick={() => setIsRevisionModalOpen(true)}
              />

              <Button
                label="Setujui"
                variant="primary"
                className="flex-1"
                onClick={() => setIsApproveModalOpen(true)}
              />
            </div>
          )}

          {isRejected && (
            <DetailSection title="Catatan Penolakan">
              <p
                className="
                  whitespace-pre-wrap
                  wrap-break-word
                  text-xs
                  leading-relaxed
                  text-text-title
                  sm:text-sm
                "
              >
                {currentDesign.rejectionNote || "-"}
              </p>
            </DetailSection>
          )}
        </div>
      </div>

      {/* Modals */}
      {canManageRequest && isAssignModalOpen && (
        <AssignDesignOfficerModal
          isOpen={isAssignModalOpen}
          selectedOfficer={selectedOfficer}
          onClose={() => setIsAssignModalOpen(false)}
          onAssign={handleSelectOfficer}
        />
      )}

      {canManageRequest && isRejectModalOpen && (
        <RejectDesignModal
          isOpen={isRejectModalOpen}
          isSubmitting={isRejecting}
          onClose={() => setIsRejectModalOpen(false)}
          onConfirm={handleRejectRequest}
        />
      )}

      {canUploadDraft && isUploadDraftModalOpen && (
        <UploadDraftModal
          isOpen={isUploadDraftModalOpen}
          isSubmitting={isUploadingDraft}
          onClose={() => setIsUploadDraftModalOpen(false)}
          onSubmit={handleUploadDraft}
        />
      )}

      {canReviewDraft && (
        <ApproveDraftModal
          isOpen={isApproveModalOpen}
          isSubmitting={isApproving}
          onClose={() => setIsApproveModalOpen(false)}
          onConfirm={handleApproveDraft}
        />
      )}

      {canReviewDraft && isRevisionModalOpen && (
        <RequestRevisionModal
          isOpen={isRevisionModalOpen}
          isSubmitting={isSendingRevision}
          onClose={() => setIsRevisionModalOpen(false)}
          onConfirm={handleRequestRevision}
        />
      )}
    </div>
  );
}
