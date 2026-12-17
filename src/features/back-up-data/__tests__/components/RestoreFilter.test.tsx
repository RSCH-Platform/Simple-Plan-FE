import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import RestoreFilter from "../../components/RestoreFilter";

vi.mock("@/components/ui/ui-template/DateInput", () => ({
  default: ({
    onRangeChange,
  }: {
    onRangeChange: (range: { start: string; end: string }) => void;
  }) => (
    <button onClick={() => onRangeChange({ start: "2026-02-01", end: "2026-02-28" })}>
      Choose dates
    </button>
  ),
}));
const filters = {
  search: "",
  status: "all" as const,
  backupHistoryId: "all",
  startDate: "",
  endDate: "",
};
describe("desktop restore filters", () => {
  it("updates status, source and dates independently", async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    render(
      <RestoreFilter
        filters={filters}
        sourceOptions={[
          { label: "All sources", value: "all" },
          { label: "fiction.zip", value: "7" },
        ]}
        onChange={change}
      />,
    );
    const dropdowns = screen.getAllByRole("button", { expanded: false });
    await user.click(dropdowns[0]);
    await user.click(screen.getByRole("option", { name: "Gagal" }));
    expect(change).toHaveBeenCalledWith({ ...filters, status: "failed" });
    await user.click(dropdowns[1]);
    await user.click(screen.getByRole("option", { name: "fiction.zip" }));
    expect(change).toHaveBeenCalledWith({ ...filters, backupHistoryId: "7" });
    await user.click(screen.getByRole("button", { name: "Choose dates" }));
    expect(change).toHaveBeenCalledWith({
      ...filters,
      startDate: "2026-02-01",
      endDate: "2026-02-28",
    });
  });
  it("updates search without changing other filters", async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    render(<RestoreFilter filters={filters} sourceOptions={[]} onChange={change} />);
    await user.type(screen.getByPlaceholderText("Cari data..."), "x");
    expect(change).toHaveBeenCalledWith({ ...filters, search: "x" });
  });
});
