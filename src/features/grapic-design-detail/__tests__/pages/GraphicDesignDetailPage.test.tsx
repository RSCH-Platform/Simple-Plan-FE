import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import GraphicDesignDetailPage from "../../pages/GraphicDesignDetailPage";
import type { GraphicDesignDetail } from "../../types/graphicDesignDetail.types";

const mocks = vi.hoisted(() => ({
  detail: vi.fn(),
  reject: vi.fn(),
  assign: vi.fn(),
  upload: vi.fn(),
  approve: vi.fn(),
  revision: vi.fn(),
  final: vi.fn(),
  officers: vi.fn(),
  toast: vi.fn(),
  user: { id: 1, role: "super-admin" },
}));
vi.mock("@/features/auth-login/context/AuthContext", () => ({
  useAuth: () => ({ user: mocks.user }),
}));
vi.mock("@/components/ui/ui-template/UseToast", () => ({
  useToast: () => ({ showToast: mocks.toast }),
}));
vi.mock("../../services/graphicDesignDetail", () => ({
  getGraphicDesignDetail: mocks.detail,
  rejectGraphicDesign: mocks.reject,
  assignGraphicDesign: mocks.assign,
  uploadGraphicDesignDraft: mocks.upload,
  approveGraphicDesignDraft: mocks.approve,
  requestGraphicDesignRevision: mocks.revision,
  getGraphicDesignFinalFile: mocks.final,
  getDesignOfficerOptions: mocks.officers,
}));
const design: GraphicDesignDetail = {
  id: "7",
  requestNumber: "REQ-7",
  title: "Fictional poster",
  status: "Baru",
  priority: null,
  designType: "Poster",
  description: "Sample brief",
  requiredDate: "5 Mar 2026",
  requesterId: 2,
  requesterName: "Ayu",
  unit: "Fictional unit",
  requestDate: "1 Mar 2026",
  assignee: null,
  referenceFile: null,
  draft: null,
  history: [],
  rejectionNote: null,
  revisionNote: null,
};
function showPage() {
  return render(
    <MemoryRouter initialEntries={["/design/7"]}>
      <Routes>
        <Route path="/design/:designId" element={<GraphicDesignDetailPage />} />
      </Routes>
    </MemoryRouter>,
  );
}
beforeEach(() => {
  vi.resetAllMocks();
  mocks.user = { id: 1, role: "super-admin" };
  mocks.detail.mockResolvedValue(design);
});
describe("graphic design detail page", () => {
  it("loads a request and shows super-admin actions", async () => {
    showPage();
    expect(screen.getByText("Memuat detail request desain...")).toBeInTheDocument();
    expect(await screen.findByText("Fictional poster")).toBeInTheDocument();
    expect(mocks.detail).toHaveBeenCalledWith("7");
    expect(screen.getByRole("button", { name: "Proses" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Tolak" })).toBeInTheDocument();
  });
  it("displays API errors", async () => {
    mocks.detail.mockRejectedValue(new Error("Request unavailable"));
    showPage();
    expect(await screen.findByText("Request unavailable")).toBeInTheDocument();
  });
  it("validates assignment fields before sending a mutation", async () => {
    const user = userEvent.setup();
    showPage();
    await screen.findByText("Fictional poster");
    await user.click(screen.getByRole("button", { name: "Proses" }));
    await user.click(screen.getByRole("button", { name: "Simpan dan Tugaskan" }));
    expect(screen.getByText("Prioritas wajib diisi!")).toBeInTheDocument();
    expect(screen.getByText("Petugas wajib diisi!")).toBeInTheDocument();
    expect(mocks.assign).not.toHaveBeenCalled();
  });
  it("assigns a selected officer with a priority", async () => {
    const user = userEvent.setup();
    const officer = { id: 5, name: "Ayu Fiksi", role: "Desainer", initials: "AF" };
    mocks.officers.mockResolvedValue([officer]);
    mocks.assign.mockResolvedValue({
      ...design,
      status: "Ditugaskan",
      priority: "Tinggi",
      assignee: officer,
    });
    showPage();
    await screen.findByText("Fictional poster");
    await user.click(screen.getByRole("button", { name: "Proses" }));
    await user.click(screen.getByRole("radio", { name: "Tinggi" }));
    await user.click(screen.getByRole("button", { name: "Assign Petugas" }));
    await user.click(await screen.findByRole("button", { name: /Ayu Fiksi/ }));
    await user.click(screen.getByRole("button", { name: "Tugaskan" }));
    await user.click(screen.getByRole("button", { name: "Simpan dan Tugaskan" }));
    await waitFor(() =>
      expect(mocks.assign).toHaveBeenCalledWith("7", { priority: "Tinggi", officerId: 5 }),
    );
    expect(await screen.findByText("Ditugaskan")).toBeInTheDocument();
  });
  it("cancels rejection without a request and submits a reason", async () => {
    const user = userEvent.setup();
    mocks.reject.mockResolvedValue({ ...design, status: "Ditolak", rejectionNote: "Incomplete" });
    showPage();
    await screen.findByText("Fictional poster");
    await user.click(screen.getByRole("button", { name: "Tolak" }));
    await user.click(screen.getByRole("button", { name: "Batal" }));
    expect(mocks.reject).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Tolak" }));
    await user.type(
      screen.getByPlaceholderText("Tuliskan catatan penolakan secara jelas..."),
      "Incomplete",
    );
    await user.click(screen.getAllByRole("button", { name: "Tolak" }).at(-1)!);
    await waitFor(() => expect(mocks.reject).toHaveBeenCalledWith("7", "Incomplete"));
    expect(await screen.findByText("Incomplete")).toBeInTheDocument();
  });
  it("limits upload to the assigned officer", async () => {
    mocks.user = { id: 5, role: "petugas-tik" };
    mocks.detail.mockResolvedValue({
      ...design,
      status: "Ditugaskan",
      assignee: { id: 5, name: "Designer", role: "Petugas TIK", initials: "D" },
    });
    showPage();
    expect(await screen.findByRole("button", { name: "Unggah Draft" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Proses" })).not.toBeInTheDocument();
  });
  it("limits review to the requester and approves after confirmation", async () => {
    const user = userEvent.setup();
    mocks.user = { id: 2, role: "user" };
    mocks.detail.mockResolvedValue({ ...design, status: "Menunggu Persetujuan" });
    mocks.approve.mockResolvedValue(undefined);
    showPage();
    await user.click(await screen.findByRole("button", { name: "Setujui" }));
    await user.click(screen.getByRole("button", { name: "Batal" }));
    expect(mocks.approve).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByText("Setujui Draft?")).not.toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: "Setujui" }));
    await user.click(screen.getAllByRole("button", { name: "Setujui" }).at(-1)!);
    await waitFor(() => expect(mocks.approve).toHaveBeenCalledWith("7"));
  });
  it("does not offer review actions to another user", async () => {
    mocks.user = { id: 9, role: "user" };
    mocks.detail.mockResolvedValue({ ...design, status: "Menunggu Persetujuan" });
    showPage();
    await screen.findByText("Fictional poster");
    expect(screen.queryByRole("button", { name: "Ajukan Revisi" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Setujui" })).not.toBeInTheDocument();
  });
  it("reports a failed revision request", async () => {
    const user = userEvent.setup();
    mocks.user = { id: 2, role: "user" };
    mocks.detail.mockResolvedValue({ ...design, status: "Menunggu Persetujuan" });
    mocks.revision.mockRejectedValue(new Error("Revision failed"));
    showPage();
    await user.click(await screen.findByRole("button", { name: "Ajukan Revisi" }));
    await user.type(screen.getByPlaceholderText("Masukkan catatan revisi..."), "Change color");
    await user.click(screen.getByRole("button", { name: "Kirim Revisi" }));
    await waitFor(() =>
      expect(mocks.revision).toHaveBeenCalledWith("7", { notes: "Change color" }),
    );
    expect(mocks.toast).toHaveBeenCalledWith("Revision failed", "error");
  });
});
