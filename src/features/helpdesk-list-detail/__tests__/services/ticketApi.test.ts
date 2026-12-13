import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  assignTicket,
  classifyTicket,
  createTicketHandling,
  deEscalateTicket,
  escalateTicket,
  getTicket,
  getTicketAssigneeOptions,
  getTicketClassificationOptions,
  getTickets,
  rejectTicket,
  verifyTicketResolution,
} from "../../services/ticketApi";

const fetchMock = vi.fn();
vi.mock("@/lib/apiFetch", () => ({ apiFetch: (...args: unknown[]) => fetchMock(...args) }));
vi.mock("@/features/auth-login/services/authStorage", () => ({
  getToken: () => "fictional-token",
}));
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status });
beforeEach(() => {
  fetchMock.mockReset();
});

describe("ticket API", () => {
  it("constructs list filters and forwards the abort signal", async () => {
    const signal = new AbortController().signal;
    fetchMock.mockResolvedValue(json({ data: [] }));
    expect(
      await getTickets({
        page: 2,
        per_page: 10,
        service: "tik",
        status: "baru",
        priority: "high",
        date_from: "2026-01-01",
        date_to: "2026-01-31",
        search: "pump & valve",
        signal,
      }),
    ).toEqual({ data: [] });
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v1/tickets?page=2&per_page=10&service=tik&status=baru&priority=high&date_from=2026-01-01&date_to=2026-01-31&search=pump+%26+valve",
      expect.objectContaining({
        signal,
        headers: expect.objectContaining({ Authorization: "Bearer fictional-token" }),
      }),
    );
  });
  it("unwraps detail and maps officer names, roles and initials", async () => {
    fetchMock
      .mockResolvedValueOnce(json({ data: { id: 7 } }))
      .mockResolvedValueOnce(
        json({ data: [{ id: "2", nama: "Ayu Putri", jabatan: "Technician" }, { id: 3 }] }),
      );
    expect(await getTicket("7")).toEqual({ id: 7 });
    expect(await getTicketAssigneeOptions("7", " Ayu ")).toEqual([
      { id: 2, name: "Ayu Putri", role: "Technician", initials: "AP" },
      { id: 3, name: "", role: "Petugas", initials: "" },
    ]);
    expect(fetchMock.mock.calls[1][0]).toBe("/api/v1/tickets/7/assignee-options?search=Ayu");
  });
  it.each([
    ["classify", () => classifyTicket("7", { quality_category_id: 2 }), { quality_category_id: 2 }],
    [
      "assign",
      () => assignTicket("7", { assigned_officer_id: 4, priority: "high" }),
      { assigned_officer_id: 4, priority: "high" },
    ],
    ["reject", () => rejectTicket("7", { reason: "duplicate" }), { reason: "duplicate" }],
    ["escalate", () => escalateTicket("7"), {}],
    [
      "verify",
      () => verifyTicketResolution("7", { is_approved: false, keterangan_kendala: "still broken" }),
      { is_approved: false, keterangan_kendala: "still broken" },
    ],
  ])("posts %s payload", async (path, request, payload) => {
    fetchMock.mockResolvedValue(json({ message: "ok" }));
    await expect(request()).resolves.toEqual({ message: "ok" });
    expect(fetchMock).toHaveBeenCalledWith(
      `/api/v1/tickets/7/${path}`,
      expect.objectContaining({ method: "POST", body: JSON.stringify(payload) }),
    );
  });
  it("submits handling with multipart evidence and no content type override", async () => {
    const file = new File(["photo"], "result.png", { type: "image/png" });
    fetchMock.mockResolvedValue(json({ message: "saved" }));
    await createTicketHandling("7", {
      notes: "repaired",
      status: "terselesaikan",
      started_at: "2026-01-01T10:00",
      completed_at: "2026-01-01T11:00",
      result_photo: file,
    });
    const init = fetchMock.mock.calls[0][1];
    expect(init.body.get("notes")).toBe("repaired");
    expect(init.body.get("result_photo")).toBe(file);
    expect(init.body.get("started_at")).toMatch(/^2026-01-01T10:00/);
    expect(init.headers).not.toHaveProperty("Content-Type");
  });
  it("returns classification data and supports empty de-escalation responses", async () => {
    fetchMock
      .mockResolvedValueOnce(json({ data: { service: "tik" } }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    expect(await getTicketClassificationOptions("tik")).toEqual({ service: "tik" });
    expect(await deEscalateTicket("7")).toBeNull();
  });
  it("reports server messages, plain text and fallback handling errors", async () => {
    fetchMock
      .mockResolvedValueOnce(json({ message: "Denied" }, 403))
      .mockResolvedValueOnce(new Response("Unavailable", { status: 500 }))
      .mockResolvedValueOnce(new Response("bad", { status: 500 }));
    await expect(escalateTicket("7")).rejects.toThrow("Denied");
    await expect(verifyTicketResolution("7", { is_approved: true })).rejects.toThrow("Unavailable");
    await expect(
      createTicketHandling("7", {
        notes: "x",
        status: "diproses",
        started_at: "2026-01-01T10:00",
        completed_at: "2026-01-01T11:00",
      }),
    ).rejects.toThrow("Gagal menyimpan penanganan tiket");
  });
  it("propagates network errors", async () => {
    fetchMock.mockRejectedValue(new TypeError("network"));
    await expect(getTickets()).rejects.toThrow("network");
  });
});
