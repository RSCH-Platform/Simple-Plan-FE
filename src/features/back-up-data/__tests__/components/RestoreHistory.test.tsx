import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import RestoreHistory from "../../components/RestoreHistory";
const api = vi.hoisted(() => ({ list: vi.fn(), detail: vi.fn(), toast: vi.fn() }));
vi.mock("../../services/backupService", () => ({
  BackupApiError: class extends Error {
    status = 500;
  },
  backupService: { getRestores: api.list, getRestore: api.detail },
}));
vi.mock("@/components/ui/ui-template/UseToast", () => ({
  useToast: () => ({ showToast: api.toast }),
}));
const record = {
  id: 4,
  backup_history_id: 7,
  backup_source: { file_name: "fiction.zip" },
  safety_backup: null,
  status: "success",
  current_step: null,
  performed_by: { id: 1, name: "Ayu" },
  started_at: null,
  finished_at: null,
  created_at: "2026-01-01T00:00:00Z",
  failure_message: null,
  rollback_status: null,
  rollback_failure_message: null,
};
const meta = { current_page: 1, last_page: 1, total: 1, per_page: 10, from: 1, to: 1 };
beforeEach(() => {
  vi.resetAllMocks();
});
describe("restore history", () => {
  it("loads a history record and opens its details", async () => {
    const user = userEvent.setup();
    api.list.mockResolvedValue({ data: [record], meta });
    api.detail.mockResolvedValue(record);
    render(
      <MemoryRouter initialEntries={["/?tab=restore"]}>
        <RestoreHistory />
      </MemoryRouter>,
    );
    expect((await screen.findAllByText("fiction.zip")).length).toBeGreaterThan(0);
    await user.click(screen.getByRole("button", { name: "Lihat detail pemulihan fiction.zip" }));
    await waitFor(() => expect(api.detail).toHaveBeenCalledWith("4", expect.any(AbortSignal)));
  });
  it("displays an error and retries", async () => {
    const user = userEvent.setup();
    api.list
      .mockRejectedValueOnce(new Error("History failed"))
      .mockResolvedValueOnce({ data: [], meta: { ...meta, total: 0 } });
    render(
      <MemoryRouter>
        <RestoreHistory />
      </MemoryRouter>,
    );
    expect((await screen.findAllByRole("alert"))[0]).toHaveTextContent("History failed");
    await user.click(screen.getAllByRole("button", { name: "Coba Lagi" })[0]);
    await waitFor(() => expect(api.list).toHaveBeenCalledTimes(2));
  });
  it("shows loading and then an empty history", async () => {
    let resolveList!: (value: unknown) => void;
    api.list.mockReturnValue(
      new Promise((resolve) => {
        resolveList = resolve;
      }),
    );
    render(
      <MemoryRouter>
        <RestoreHistory />
      </MemoryRouter>,
    );
    expect(screen.getAllByText("Memuat data pemulihan...").length).toBeGreaterThan(0);
    resolveList({ data: [], meta: { ...meta, total: 0, from: null, to: null } });
    expect((await screen.findAllByText("Tidak ada data pemulihan")).length).toBeGreaterThan(0);
  });
});
