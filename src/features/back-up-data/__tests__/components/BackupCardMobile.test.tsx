import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import BackupCardMobile from "../../components/BackupCardMobile";
import type { Backup } from "../../types/backup.types";
const backup: Backup = {
  id: "7",
  fileName: "fiction.zip",
  backupDate: "2026-01-01",
  type: "manual",
  status: "success",
  performedBy: "Ayu",
  fileSize: 1,
};
describe("mobile backup card", () => {
  it("renders details and calls the selected action", async () => {
    const user = userEvent.setup();
    const download = vi.fn();
    render(
      <BackupCardMobile
        backup={backup}
        onRestore={vi.fn()}
        onDownload={download}
        onDelete={vi.fn()}
      />,
    );
    expect(screen.getByText("fiction.zip")).toBeInTheDocument();
    expect(screen.getByText("Ayu")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Download/ }));
    expect(download).toHaveBeenCalledWith(backup);
  });
  it("disables file actions for unavailable files", () => {
    render(
      <BackupCardMobile
        backup={{ ...backup, fileAvailable: false }}
        onRestore={vi.fn()}
        onDownload={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    for (const button of screen.getAllByRole("button")) expect(button).toBeDisabled();
  });
});
