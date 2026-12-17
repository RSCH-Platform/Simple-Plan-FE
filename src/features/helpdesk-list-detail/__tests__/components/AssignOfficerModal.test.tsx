import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AssignOfficerModal from "../../components/AssignOfficerModal";
const load = vi.hoisted(() => vi.fn());
vi.mock("../../services/ticketApi", () => ({ getTicketAssigneeOptions: load }));
beforeEach(() => {
  load.mockReset();
});
describe("AssignOfficerModal", () => {
  it("selects and assigns an officer", async () => {
    const user = userEvent.setup();
    const assign = vi.fn();
    const close = vi.fn();
    const officer = { id: 4, name: "Ayu Putri", role: "Technician", initials: "AP" };
    load.mockResolvedValue([officer]);
    render(
      <AssignOfficerModal
        isOpen
        ticketId="7"
        selectedOfficer={null}
        onClose={close}
        onAssign={assign}
      />,
    );
    await user.click(await screen.findByRole("button", { name: /Ayu Putri/ }));
    await user.click(screen.getByRole("button", { name: "Tugaskan" }));
    expect(assign).toHaveBeenCalledWith(officer);
    expect(close).toHaveBeenCalledOnce();
  });
  it("shows errors and does not assign without a selection", async () => {
    const user = userEvent.setup();
    const assign = vi.fn();
    load.mockRejectedValue(new Error("Unavailable"));
    render(
      <AssignOfficerModal
        isOpen
        ticketId="7"
        selectedOfficer={null}
        onClose={vi.fn()}
        onAssign={assign}
      />,
    );
    expect(await screen.findByText("Unavailable")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Tugaskan" }));
    expect(assign).not.toHaveBeenCalled();
  });
});
