import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import EscalationModal from "../../components/EscalationModal";
describe("EscalationModal", () => {
  it("requires destination and notes and submits the trimmed values", async () => {
    const user = userEvent.setup();
    const save = vi.fn();
    render(<EscalationModal isOpen onClose={vi.fn()} onSave={save} />);
    await user.click(screen.getByRole("button", { name: "Kirim Eskalasi" }));
    expect(screen.getByText("Tujuan eskalasi wajib dipilih.")).toBeInTheDocument();
    expect(screen.getByText("Catatan eskalasi wajib diisi.")).toBeInTheDocument();
    await user.click(screen.getByText("Pilih tujuan eskalasi"));
    await user.click(screen.getByText("Vendor"));
    await user.type(screen.getByPlaceholderText(/Tuliskan alasan/), "  Requires specialist  ");
    await user.click(screen.getByRole("button", { name: "Kirim Eskalasi" }));
    expect(save).toHaveBeenCalledWith({ destination: "Vendor", notes: "Requires specialist" });
  });
});
