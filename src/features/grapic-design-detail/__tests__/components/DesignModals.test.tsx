import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AssignDesignOfficerModal from "../../components/AssignDesignOfficerModal";
import RejectDesignModal from "../../components/RejectDesignModal";
import RequestRevisionModal from "../../components/RequestRevisionModal";
import ApproveDraftModal from "../../components/ApproveDraftModal";
import UploadDraftModal from "../../components/UploadDraftModal";

const api = vi.hoisted(() => ({ officers: vi.fn() }));
vi.mock("../../services/graphicDesignDetail", () => ({ getDesignOfficerOptions: api.officers }));
beforeEach(() => {
  vi.resetAllMocks();
});
describe("design request dialogs", () => {
  it("requires an officer and returns the selected officer", async () => {
    const user = userEvent.setup();
    const assign = vi.fn();
    const close = vi.fn();
    const officer = { id: 5, name: "Ayu Fiksi", role: "Desainer", initials: "AF" };
    api.officers.mockResolvedValue([officer]);
    render(
      <AssignDesignOfficerModal isOpen selectedOfficer={null} onAssign={assign} onClose={close} />,
    );
    expect(screen.getByRole("button", { name: "Tugaskan" })).toBeDisabled();
    await user.click(await screen.findByRole("button", { name: /Ayu Fiksi/ }));
    await user.click(screen.getByRole("button", { name: "Tugaskan" }));
    expect(assign).toHaveBeenCalledWith(officer);
    expect(close).toHaveBeenCalledOnce();
  });
  it("displays an officer loading error", async () => {
    api.officers.mockRejectedValue(new Error("Officer list failed"));
    render(
      <AssignDesignOfficerModal
        isOpen
        selectedOfficer={null}
        onAssign={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(await screen.findByText("Officer list failed")).toBeInTheDocument();
  });
  it("validates and trims the rejection reason", async () => {
    const user = userEvent.setup();
    const confirm = vi.fn();
    render(<RejectDesignModal isOpen isSubmitting={false} onClose={vi.fn()} onConfirm={confirm} />);
    await user.click(screen.getByRole("button", { name: "Tolak" }));
    expect(screen.getByText("Catatan penolakan wajib diisi!")).toBeInTheDocument();
    await user.type(screen.getByLabelText(/Catatan Penolakan/), "  Missing detail  ");
    await user.click(screen.getByRole("button", { name: "Tolak" }));
    expect(confirm).toHaveBeenCalledWith("Missing detail");
  });
  it("validates and trims revision notes", async () => {
    const user = userEvent.setup();
    const confirm = vi.fn();
    render(
      <RequestRevisionModal isOpen isSubmitting={false} onClose={vi.fn()} onConfirm={confirm} />,
    );
    await user.click(screen.getByRole("button", { name: "Kirim Revisi" }));
    expect(screen.getByText("Catatan revisi wajib diisi!")).toBeInTheDocument();
    await user.type(screen.getByPlaceholderText("Masukkan catatan revisi..."), "  Change color  ");
    await user.click(screen.getByRole("button", { name: "Kirim Revisi" }));
    expect(confirm).toHaveBeenCalledWith("Change color");
  });
  it("confirms or cancels approval and disables actions while submitting", async () => {
    const user = userEvent.setup();
    const confirm = vi.fn();
    const close = vi.fn();
    const view = render(
      <ApproveDraftModal isOpen isSubmitting={false} onClose={close} onConfirm={confirm} />,
    );
    await user.click(screen.getByRole("button", { name: "Batal" }));
    expect(close).toHaveBeenCalledOnce();
    expect(confirm).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Setujui" }));
    expect(confirm).toHaveBeenCalledOnce();
    view.rerender(<ApproveDraftModal isOpen isSubmitting onClose={close} onConfirm={confirm} />);
    expect(screen.getByRole("button", { name: "Memproses..." })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Batal" })).toBeDisabled();
  });
  it("requires a draft file before submission", async () => {
    const user = userEvent.setup();
    const submit = vi.fn();
    render(<UploadDraftModal isOpen isSubmitting={false} onClose={vi.fn()} onSubmit={submit} />);
    await user.click(screen.getByRole("button", { name: "Kirim Draft" }));
    expect(screen.getByText("File draft wajib diunggah!")).toBeInTheDocument();
    expect(submit).not.toHaveBeenCalled();
  });
  it("submits a selected file with trimmed notes", async () => {
    const user = userEvent.setup();
    const submit = vi.fn();
    const view = render(
      <UploadDraftModal isOpen isSubmitting={false} onClose={vi.fn()} onSubmit={submit} />,
    );
    const file = new File(["fiction"], "draft.pdf", { type: "application/pdf" });
    const input =
      view.container.querySelector('input[type="file"]') ??
      document.querySelector('input[type="file"]');
    expect(input).not.toBeNull();
    await user.upload(input as HTMLInputElement, file);
    await user.type(screen.getByLabelText(/Catatan Draft/), "  First version  ");
    await user.click(screen.getByRole("button", { name: "Kirim Draft" }));
    expect(submit).toHaveBeenCalledWith(file, "First version");
  });
});
