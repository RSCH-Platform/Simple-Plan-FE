import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import BackupFilter from "../../components/BackupFilter";

vi.mock("@/components/ui/ui-template/DateInput", () => ({
  default: ({
    onRangeChange,
  }: {
    onRangeChange: (range: { start: string; end: string }) => void;
  }) => (
    <button onClick={() => onRangeChange({ start: "2026-01-01", end: "2026-01-31" })}>
      Choose dates
    </button>
  ),
}));
const filters = {
  search: "",
  type: "all" as const,
  status: "all" as const,
  startDate: "",
  endDate: "",
};
describe("desktop backup filters", () => {
  it("updates type, status and dates without altering other values", async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    render(<BackupFilter filters={filters} onChange={change} />);
    const dropdowns = screen.getAllByRole("button", { expanded: false });
    await user.click(dropdowns[0]);
    await user.click(screen.getByRole("option", { name: "Backup Manual" }));
    expect(change).toHaveBeenCalledWith({ ...filters, type: "manual" });
    await user.click(dropdowns[1]);
    await user.click(screen.getByRole("option", { name: "Berhasil" }));
    expect(change).toHaveBeenCalledWith({ ...filters, status: "success" });
    await user.click(screen.getByRole("button", { name: "Choose dates" }));
    expect(change).toHaveBeenCalledWith({
      ...filters,
      startDate: "2026-01-01",
      endDate: "2026-01-31",
    });
  });
  it("updates the search query", async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    render(<BackupFilter filters={filters} onChange={change} />);
    await user.type(screen.getByPlaceholderText("Cari data..."), "a");
    expect(change).toHaveBeenCalledWith({ ...filters, search: "a" });
  });
});
