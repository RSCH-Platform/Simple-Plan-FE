import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import BackupDataPage from "../../pages/BackupDataPage";
const mocks = vi.hoisted(() => ({
  get: vi.fn(),
  schedule: vi.fn(),
  create: vi.fn(),
  remove: vi.fn(),
  restore: vi.fn(),
  detail: vi.fn(),
  restores: vi.fn(),
  download: vi.fn(),
  toast: vi.fn(),
}));
vi.mock("../../services/backupService", () => ({
  BackupApiError: class extends Error {
    status = 500;
  },
  backupService: {
    getBackups: mocks.get,
    getSchedule: mocks.schedule,
    createBackup: mocks.create,
    deleteBackup: mocks.remove,
    createRestore: mocks.restore,
    getRestore: mocks.detail,
    getRestores: mocks.restores,
    downloadBackup: mocks.download,
  },
}));
vi.mock("@/components/ui/ui-template/UseToast", () => ({
  useToast: () => ({ showToast: mocks.toast }),
}));
const backup = {
  id: "7",
  fileName: "fiction.zip",
  backupDate: "2026-01-01T00:00:00Z",
  type: "manual",
  status: "success",
  performedBy: "Ayu",
  fileSize: 1,
  fileAvailable: true,
};
beforeEach(() => {
  vi.resetAllMocks();
  mocks.get.mockResolvedValue({
    backups: [backup],
    meta: { current_page: 1, last_page: 1, per_page: 10, total: 1, from: 1, to: 1 },
  });
  mocks.schedule.mockResolvedValue({
    enabled: true,
    frequency: "daily",
    time: "02:00",
    dayOfWeek: 1,
    dayOfMonth: 1,
  });
  mocks.detail.mockResolvedValue({
    id: 42,
    backup_history_id: 7,
    backup_source: null,
    safety_backup: null,
    status: "success",
    current_step: null,
    performed_by: null,
    started_at: null,
    finished_at: null,
    created_at: "2026-01-01",
    failure_message: null,
    rollback_status: null,
    rollback_failure_message: null,
  });
  mocks.restores.mockResolvedValue({
    data: [],
    meta: { current_page: 1, last_page: 1, total: 0, per_page: 10 },
  });
});
function showPage() {
  return render(
    <MemoryRouter>
      <BackupDataPage />
    </MemoryRouter>,
  );
}
describe("backup page workflows", () => {
  it("cancels and confirms a manual backup", async () => {
    const user = userEvent.setup();
    mocks.create.mockResolvedValue(undefined);
    showPage();
    await screen.findAllByText("fiction.zip");
    await user.click(screen.getByRole("button", { name: "Back Up" }));
    await user.click(screen.getByRole("button", { name: "Batal" }));
    expect(mocks.create).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Back Up" }));
    await user.click(screen.getByRole("button", { name: "Ya" }));
    await waitFor(() => expect(mocks.create).toHaveBeenCalledOnce());
    expect(mocks.toast).toHaveBeenCalledWith(
      "Back up masuk antrean. Status akan diperbarui otomatis.",
      "success",
    );
  });
  it("cancels deletion without a request and deletes only after confirmation", async () => {
    const user = userEvent.setup();
    mocks.remove.mockResolvedValue(undefined);
    showPage();
    await screen.findAllByText("fiction.zip");
    await user.click(screen.getByRole("button", { name: "Aksi fiction.zip" }));
    await user.click(screen.getByRole("menuitem", { name: "Hapus" }));
    await user.click(screen.getByRole("button", { name: "Batal" }));
    expect(mocks.remove).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Aksi fiction.zip" }));
    await user.click(screen.getByRole("menuitem", { name: "Hapus" }));
    await user.click(screen.getByRole("button", { name: "Ya" }));
    await waitFor(() => expect(mocks.remove).toHaveBeenCalledWith("7"));
  });
  it("requires the restore confirmation before submitting", async () => {
    const user = userEvent.setup();
    mocks.restore.mockResolvedValue({ id: 42 });
    showPage();
    await screen.findAllByText("fiction.zip");
    await user.click(screen.getByRole("button", { name: "Aksi fiction.zip" }));
    await user.click(screen.getByRole("menuitem", { name: "Pulihkan" }));
    expect(screen.getAllByRole("button", { name: "Pulihkan" }).at(-1)).toBeDisabled();
    expect(mocks.restore).not.toHaveBeenCalled();
    await user.type(screen.getByPlaceholderText("PULIHKAN"), "PULIHKAN");
    await user.click(screen.getAllByRole("button", { name: "Pulihkan" }).at(-1)!);
    await waitFor(() => expect(mocks.restore).toHaveBeenCalledWith("7", "PULIHKAN"));
  });
  it("reports a manual backup request failure", async () => {
    const user = userEvent.setup();
    mocks.create.mockRejectedValue(new Error("Backup failed"));
    showPage();
    await screen.findAllByText("fiction.zip");
    await user.click(screen.getByRole("button", { name: "Back Up" }));
    await user.click(screen.getByRole("button", { name: "Ya" }));
    await waitFor(() => expect(mocks.toast).toHaveBeenCalledWith("Backup failed", "error"));
  });
  it("reports a deletion failure", async () => {
    const user = userEvent.setup();
    mocks.remove.mockRejectedValue(new Error("Delete failed"));
    showPage();
    await screen.findAllByText("fiction.zip");
    await user.click(screen.getByRole("button", { name: "Aksi fiction.zip" }));
    await user.click(screen.getByRole("menuitem", { name: "Hapus" }));
    await user.click(screen.getByRole("button", { name: "Ya" }));
    await waitFor(() => expect(mocks.toast).toHaveBeenCalledWith("Delete failed", "error"));
  });
  it("downloads the selected backup through the service", async () => {
    const user = userEvent.setup();
    mocks.download.mockResolvedValue(undefined);
    showPage();
    await screen.findAllByText("fiction.zip");
    await user.click(screen.getByRole("button", { name: "Aksi fiction.zip" }));
    await user.click(screen.getByRole("menuitem", { name: "Download" }));
    expect(mocks.download).toHaveBeenCalledWith("7", "fiction.zip");
  });
  it("reports a failed initial backup request", async () => {
    mocks.get.mockRejectedValue(new Error("List failed"));
    showPage();
    await waitFor(() => expect(mocks.toast).toHaveBeenCalledWith("List failed", "error"));
  });
  it("reports a failed download", async () => {
    const user = userEvent.setup();
    mocks.download.mockRejectedValue(new Error("Download failed"));
    showPage();
    await screen.findAllByText("fiction.zip");
    await user.click(screen.getByRole("button", { name: "Aksi fiction.zip" }));
    await user.click(screen.getByRole("menuitem", { name: "Download" }));
    await waitFor(() => expect(mocks.toast).toHaveBeenCalledWith("Download failed", "error"));
  });
  it("reports a failed restoration request", async () => {
    const user = userEvent.setup();
    mocks.restore.mockRejectedValue(new Error("Restore failed"));
    showPage();
    await screen.findAllByText("fiction.zip");
    await user.click(screen.getByRole("button", { name: "Aksi fiction.zip" }));
    await user.click(screen.getByRole("menuitem", { name: "Pulihkan" }));
    await user.type(screen.getByPlaceholderText("PULIHKAN"), "PULIHKAN");
    await user.click(screen.getAllByRole("button", { name: "Pulihkan" }).at(-1)!);
    await waitFor(() => expect(mocks.toast).toHaveBeenCalledWith("Restore failed", "error"));
  });
  it("switches to restoration history", async () => {
    const user = userEvent.setup();
    showPage();
    await screen.findAllByText("fiction.zip");
    await user.click(screen.getByRole("button", { name: "Histori Pemulihan" }));
    await waitFor(() => expect(mocks.restores).toHaveBeenCalled());
    expect(screen.getByRole("button", { name: "Histori Pemulihan" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });
});
