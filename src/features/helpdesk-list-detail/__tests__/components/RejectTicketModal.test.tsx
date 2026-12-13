import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import RejectTicketModal from "../../components/RejectTicketModal";

describe("RejectTicketModal", () => {
  it("validates a blank reason and submits a trimmed reason", async () => {
    const user = userEvent.setup();
    const confirm = vi.fn();
    render(
      <RejectTicketModal isOpen ticketCode="T-42" onClose={vi.fn()} onConfirmReject={confirm} />,
    );
    expect(screen.getByText("#T-42")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Tolak Tiket" }));
    expect(screen.getByText("Alasan penolakan tidak boleh kosong.")).toBeInTheDocument();
    expect(confirm).not.toHaveBeenCalled();
    await user.type(screen.getByPlaceholderText(/Tuliskan alasan/), "  Duplicate ticket  ");
    await user.click(screen.getByRole("button", { name: "Tolak Tiket" }));
    expect(confirm).toHaveBeenCalledWith("Duplicate ticket");
  });
  it("clears entered data when cancelled", async () => {
    const user = userEvent.setup();
    const close = vi.fn();
    render(<RejectTicketModal isOpen onClose={close} onConfirmReject={vi.fn()} />);
    const field = screen.getByPlaceholderText(/Tuliskan alasan/);
    await user.type(field, "Duplicate");
    await user.click(screen.getByRole("button", { name: "Batal" }));
    expect(close).toHaveBeenCalledOnce();
    expect(field).toHaveValue("");
  });
});
