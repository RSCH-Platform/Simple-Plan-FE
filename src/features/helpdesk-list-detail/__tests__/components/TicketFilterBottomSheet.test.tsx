import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { TicketFilterBottomSheet } from "../../components/TicketFilterBottomSheet";

describe("TicketFilterBottomSheet", () => {
  it("applies selected status and priority and closes", async () => {
    const user = userEvent.setup();
    const apply = vi.fn();
    const close = vi.fn();
    render(<TicketFilterBottomSheet isOpen onClose={close} onApply={apply} />);
    await user.click(screen.getByRole("button", { name: "Baru" }));
    await user.click(screen.getByRole("button", { name: "High" }));
    expect(screen.getByRole("button", { name: "High" })).toHaveAttribute("aria-pressed", "true");
    await user.click(screen.getByRole("button", { name: "Terapkan" }));
    expect(apply).toHaveBeenCalledWith({
      status: "baru",
      priority: "high",
      dateFrom: "",
      dateTo: "",
    });
    expect(close).toHaveBeenCalledOnce();
  });
  it("resets initial filters", async () => {
    const user = userEvent.setup();
    const apply = vi.fn();
    render(
      <TicketFilterBottomSheet
        isOpen
        onClose={vi.fn()}
        onApply={apply}
        initialFilters={{
          status: "baru",
          priority: "low",
          dateFrom: "2026-01-01",
          dateTo: "2026-01-02",
        }}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Reset" }));
    expect(apply).toHaveBeenCalledWith({ status: "", priority: "", dateFrom: "", dateTo: "" });
  });
});
