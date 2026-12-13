import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import BackupFilterMobile from "../../components/BackupFilterMobile";
describe("mobile backup filters", () => {
  const filters = {
    search: "pump",
    type: "manual" as const,
    status: "all" as const,
    startDate: "",
    endDate: "",
  };
  it("applies a selected status and closes", async () => {
    const user = userEvent.setup();
    const apply = vi.fn();
    const close = vi.fn();
    render(<BackupFilterMobile show filters={filters} onApply={apply} onClose={close} />);
    await user.click(screen.getByText("Berhasil"));
    await user.click(screen.getByRole("button", { name: "Terapkan" }));
    expect(apply).toHaveBeenCalledWith({ ...filters, status: "success" });
    expect(close).toHaveBeenCalledOnce();
  });
  it("resets filters while preserving the search", async () => {
    const user = userEvent.setup();
    const apply = vi.fn();
    render(
      <BackupFilterMobile
        show
        filters={{ ...filters, status: "failed" }}
        onApply={apply}
        onClose={vi.fn()}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Reset" }));
    expect(apply).toHaveBeenCalledWith({ ...filters, type: "all", status: "all" });
  });
});
