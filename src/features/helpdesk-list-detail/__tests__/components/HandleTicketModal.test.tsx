import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import HandleTicketModal from "../../components/HandleTicketModal";
vi.mock("@/components/ui/ui-template/UseToast", () => ({
  useToast: () => ({ showToast: vi.fn() }),
}));
describe("HandleTicketModal", () => {
  it("requires a start time, completion time and notes", async () => {
    const user = userEvent.setup();
    const save = vi.fn();
    render(
      <HandleTicketModal
        isOpen
        ticketId="7"
        startedAtFromDb={null}
        onClose={vi.fn()}
        onSave={save}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Kirim" }));
    expect(screen.getByText("Waktu mulai perbaikan wajib diisi.")).toBeInTheDocument();
    expect(screen.getByText("Waktu selesai perbaikan wajib diisi.")).toBeInTheDocument();
    expect(screen.getByText("Catatan penanganan wajib diisi.")).toBeInTheDocument();
    expect(save).not.toHaveBeenCalled();
  });
  it("disables submission while saving", () => {
    render(
      <HandleTicketModal
        isOpen
        ticketId="7"
        startedAtFromDb="2026-01-01T10:00:00Z"
        onClose={vi.fn()}
        onSave={vi.fn()}
        isSaving
      />,
    );
    expect(screen.getByRole("button", { name: "Mengirim..." })).toBeDisabled();
  });
  it("rejects a completion time before the start", async () => {
    const user = userEvent.setup();
    const save = vi.fn();
    render(
      <HandleTicketModal
        isOpen
        ticketId="7"
        startedAtFromDb="2026-01-02T10:00:00"
        onClose={vi.fn()}
        onSave={save}
      />,
    );
    const inputs = document.body.querySelectorAll('input[type="datetime-local"]');
    fireEvent.change(inputs[1], { target: { value: "2026-01-01T10:00" } });
    await user.type(screen.getByPlaceholderText(/Tuliskan catatan/), "Repaired");
    await user.click(screen.getByRole("button", { name: "Kirim" }));
    expect(
      screen.getByText("Waktu selesai harus sama dengan atau setelah waktu mulai."),
    ).toBeInTheDocument();
    expect(save).not.toHaveBeenCalled();
  });
  it("submits trimmed notes and a result photo", async () => {
    const user = userEvent.setup();
    const save = vi.fn().mockResolvedValue(undefined);
    render(
      <HandleTicketModal
        isOpen
        ticketId="7"
        startedAtFromDb="2026-01-02T10:00:00"
        onClose={vi.fn()}
        onSave={save}
      />,
    );
    fireEvent.change(document.body.querySelectorAll('input[type="datetime-local"]')[1], {
      target: { value: "2026-01-02T11:00" },
    });
    await user.type(screen.getByPlaceholderText(/Tuliskan catatan/), "  Fixed  ");
    const photo = new File(["image"], "result.png", { type: "image/png" });
    await user.upload(document.body.querySelector('input[type="file"]') as HTMLInputElement, photo);
    await user.click(screen.getByRole("button", { name: "Kirim" }));
    expect(save).toHaveBeenCalledWith({
      status: "terselesaikan",
      startedAt: "2026-01-02T10:00",
      completedAt: "2026-01-02T11:00",
      notes: "Fixed",
      photo,
    });
  });
});
