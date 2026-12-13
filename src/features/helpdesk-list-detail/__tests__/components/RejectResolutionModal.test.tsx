import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import RejectResolutionModal from "../../components/RejectResolutionModal";

describe("RejectResolutionModal", () => {
  it("requires a reason and submits trimmed text", async () => {
    const user = userEvent.setup();
    const save = vi.fn();
    render(<RejectResolutionModal isOpen onClose={vi.fn()} onSave={save} />);
    await user.click(screen.getByRole("button", { name: "Tolak Penyelesaian" }));
    expect(screen.getByText("Keterangan kendala wajib diisi.")).toBeInTheDocument();
    expect(save).not.toHaveBeenCalled();
    await user.type(screen.getByPlaceholderText(/Tuliskan kendala/), "  Still broken  ");
    await user.click(screen.getByRole("button", { name: "Tolak Penyelesaian" }));
    expect(save).toHaveBeenCalledWith("Still broken");
  });
  it("clears the form on cancellation", async () => {
    const user = userEvent.setup();
    const close = vi.fn();
    render(<RejectResolutionModal isOpen onClose={close} onSave={vi.fn()} />);
    const field = screen.getByPlaceholderText(/Tuliskan kendala/);
    await user.type(field, "Issue");
    await user.click(screen.getByRole("button", { name: "Batal" }));
    expect(close).toHaveBeenCalledOnce();
    expect(field).toHaveValue("");
  });
});
