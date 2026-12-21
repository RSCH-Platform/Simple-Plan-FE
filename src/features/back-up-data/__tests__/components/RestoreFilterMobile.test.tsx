import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import RestoreFilterMobile from "../../components/RestoreFilterMobile";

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
  search: "fiction",
  status: "failed" as const,
  backupHistoryId: "7",
  startDate: "",
  endDate: "",
};
const sources = [
  { label: "All sources", value: "all" },
  { label: "fiction.zip", value: "7" },
];
beforeEach(() => {
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe("mobile restore filters", () => {
  it("applies the selected status, source and dates while preserving search", async () => {
    const user = userEvent.setup();
    const apply = vi.fn();
    const close = vi.fn();
    render(
      <RestoreFilterMobile
        show
        filters={filters}
        sourceOptions={sources}
        onApply={apply}
        onClose={close}
      />,
    );
    await user.click(screen.getByText("Berhasil"));
    await user.click(screen.getByRole("button", { name: "fiction.zip" }));
    await user.click(screen.getByRole("option", { name: "All sources" }));
    await user.click(screen.getByRole("button", { name: "Choose dates" }));
    await user.click(screen.getByRole("button", { name: "Terapkan" }));
    expect(apply).toHaveBeenCalledWith({
      ...filters,
      status: "success",
      backupHistoryId: "all",
      startDate: "2026-01-01",
      endDate: "2026-01-31",
    });
    expect(close).toHaveBeenCalledOnce();
  });
  it("resets selected filters but keeps the search", async () => {
    const user = userEvent.setup();
    const apply = vi.fn();
    render(
      <RestoreFilterMobile
        show
        filters={{ ...filters, startDate: "2026-01-01", endDate: "2026-01-31" }}
        sourceOptions={sources}
        onApply={apply}
        onClose={vi.fn()}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Reset" }));
    expect(apply).toHaveBeenCalledWith({
      ...filters,
      status: "all",
      backupHistoryId: "all",
      startDate: "",
      endDate: "",
    });
  });
  it("closes on Escape without applying the draft and restores body overflow", async () => {
    const user = userEvent.setup();
    const apply = vi.fn();
    const close = vi.fn();
    const view = render(
      <RestoreFilterMobile
        show
        filters={filters}
        sourceOptions={sources}
        onApply={apply}
        onClose={close}
      />,
    );
    await user.click(screen.getByText("Berhasil"));
    await user.keyboard("{Escape}");
    expect(close).toHaveBeenCalledOnce();
    expect(apply).not.toHaveBeenCalled();
    view.unmount();
    expect(document.body.style.overflow).toBe("");
  });
  it("does not render when closed", () => {
    render(
      <RestoreFilterMobile
        show={false}
        filters={filters}
        sourceOptions={sources}
        onApply={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
