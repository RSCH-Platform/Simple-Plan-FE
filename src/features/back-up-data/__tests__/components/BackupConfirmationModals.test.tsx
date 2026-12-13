import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import BackupConfirmModal from "../../components/BackupConfirmModal";
import BackupDeleteModal from "../../components/BackupDeleteModal";
import BackupRestoreModal from "../../components/BackupRestoreModal";
import type { Backup } from "../../types/backup.types";
const backup: Backup = {
  id: "7",
  fileName: "fiction.zip",
  backupDate: "2026-01-01T00:00:00Z",
  type: "manual",
  performedBy: "Ayu",
  fileSize: 1,
  status: "success",
  fileAvailable: true,
};
describe("backup confirmation dialogs", () => {
  it("cancels manual backup without confirmation", async () => {
    const user = userEvent.setup();
    const close = vi.fn();
    const confirm = vi.fn();
    render(<BackupConfirmModal show onClose={close} onConfirm={confirm} />);
    await user.click(screen.getByRole("button", { name: "Batal" }));
    expect(close).toHaveBeenCalledOnce();
    expect(confirm).not.toHaveBeenCalled();
  });
  it("confirms manual backup and disables actions while loading", async () => {
    const user = userEvent.setup();
    const confirm = vi.fn();
    const { rerender } = render(<BackupConfirmModal show onClose={vi.fn()} onConfirm={confirm} />);
    await user.click(screen.getByRole("button", { name: "Ya" }));
    expect(confirm).toHaveBeenCalledOnce();
    rerender(<BackupConfirmModal show isLoading onClose={vi.fn()} onConfirm={confirm} />);
    expect(screen.getByRole("button", { name: "Memproses..." })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Batal" })).toBeDisabled();
  });
  it("requires an explicit delete confirmation and displays the file", async () => {
    const user = userEvent.setup();
    const close = vi.fn();
    const confirm = vi.fn();
    render(<BackupDeleteModal show backup={backup} onClose={close} onConfirm={confirm} />);
    expect(screen.getByText(/fiction.zip/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Batal" }));
    expect(confirm).not.toHaveBeenCalled();
    expect(close).toHaveBeenCalledOnce();
    await user.click(screen.getByRole("button", { name: "Ya" }));
    expect(confirm).toHaveBeenCalledOnce();
  });
  it("disables deletion when no target exists or a request is pending", () => {
    const { rerender } = render(
      <BackupDeleteModal show backup={null} onClose={vi.fn()} onConfirm={vi.fn()} />,
    );
    expect(screen.getByRole("button", { name: "Ya" })).toBeDisabled();
    rerender(
      <BackupDeleteModal show backup={backup} isLoading onClose={vi.fn()} onConfirm={vi.fn()} />,
    );
    expect(screen.getByRole("button", { name: "Menghapus..." })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Batal" })).toBeDisabled();
  });
  it("only permits restoration with exact confirmation and an available successful file", async () => {
    const user = userEvent.setup();
    const confirm = vi.fn();
    const close = vi.fn();
    const { rerender } = render(
      <BackupRestoreModal show backup={backup} onClose={close} onConfirm={confirm} />,
    );
    const button = screen.getByRole("button", { name: "Pulihkan" });
    const input = screen.getByPlaceholderText("PULIHKAN");
    expect(button).toBeDisabled();
    await user.type(input, "pulihkan");
    expect(button).toBeDisabled();
    expect(confirm).not.toHaveBeenCalled();
    await user.clear(input);
    await user.type(input, "PULIHKAN");
    await user.click(button);
    expect(confirm).toHaveBeenCalledWith("PULIHKAN");
    rerender(
      <BackupRestoreModal
        show
        backup={{ ...backup, fileAvailable: false }}
        onClose={close}
        onConfirm={confirm}
      />,
    );
    expect(button).toBeDisabled();
    rerender(
      <BackupRestoreModal
        show
        backup={{ ...backup, status: "failed" }}
        onClose={close}
        onConfirm={confirm}
      />,
    );
    expect(button).toBeDisabled();
  });
  it("cancels restoration and prevents interactions while loading", async () => {
    const user = userEvent.setup();
    const confirm = vi.fn();
    const close = vi.fn();
    const { rerender } = render(
      <BackupRestoreModal show backup={backup} onClose={close} onConfirm={confirm} />,
    );
    await user.click(screen.getByRole("button", { name: "Batal" }));
    expect(close).toHaveBeenCalledOnce();
    expect(confirm).not.toHaveBeenCalled();
    rerender(
      <BackupRestoreModal show backup={backup} isLoading onClose={close} onConfirm={confirm} />,
    );
    expect(screen.getByPlaceholderText("PULIHKAN")).toBeDisabled();
    expect(screen.getByRole("button", { name: "Memproses..." })).toBeDisabled();
  });
});
