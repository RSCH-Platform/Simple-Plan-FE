import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import BackupActionMenu from "../../components/BackupActionMenu";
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
describe("backup action menu", () => {
  it.each(["Pulihkan", "Download", "Hapus"])(
    "calls the %s action with the selected backup",
    async (action) => {
      const user = userEvent.setup();
      const restore = vi.fn();
      const download = vi.fn();
      const remove = vi.fn();
      render(
        <BackupActionMenu
          backup={backup}
          onRestore={restore}
          onDownload={download}
          onDelete={remove}
        />,
      );
      await user.click(screen.getByRole("button", { name: "Aksi fiction.zip" }));
      await user.click(screen.getByRole("menuitem", { name: action }));
      expect(
        (
          { Pulihkan: restore, Download: download, Hapus: remove } as Record<string, typeof restore>
        )[action],
      ).toHaveBeenCalledWith(backup);
      expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    },
  );
  it.each([{ status: "failed" as const }, { status: "success" as const, fileAvailable: false }])(
    "disables all actions when the backup is unavailable",
    async (changes) => {
      const user = userEvent.setup();
      render(
        <BackupActionMenu
          backup={{ ...backup, ...changes }}
          onRestore={vi.fn()}
          onDownload={vi.fn()}
          onDelete={vi.fn()}
        />,
      );
      await user.click(screen.getByRole("button", { name: "Aksi fiction.zip" }));
      for (const item of screen.getAllByRole("menuitem")) expect(item).toBeDisabled();
    },
  );
});
