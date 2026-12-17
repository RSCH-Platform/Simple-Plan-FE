import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  approveGraphicDesignDraft,
  assignGraphicDesign,
  getDesignOfficerOptions,
  getGraphicDesignDetail,
  getGraphicDesignFinalFile,
  getGraphicDesignHistory,
  rejectGraphicDesign,
  requestGraphicDesignRevision,
  uploadGraphicDesignDraft,
} from "../../services/graphicDesignDetail";

const mocks = vi.hoisted(() => ({ fetch: vi.fn(), token: vi.fn() }));
vi.mock("@/lib/apiFetch", () => ({ apiFetch: mocks.fetch }));
vi.mock("@/features/auth-login/services/authStorage", () => ({ getToken: mocks.token }));
const detail = {
  id: 7,
  request_number: "REQ-7",
  title: "Poster",
  design_type: "Poster",
  description: "Fictional",
  needed_at: "2026-03-05",
  status: "baru",
  priority: "tinggi",
  requester: { id: 2, name: "Ayu" },
  unit: null,
  assigned_officer: null,
  reference_file: null,
  latest_draft: null,
  latest_revision: null,
  rejection_note: null,
  created_at: "2026-02-01T00:00:00Z",
};
const response = (data: unknown, status = 200) => ({
  ok: status < 400,
  status,
  json: async () => data,
});
beforeEach(() => {
  vi.resetAllMocks();
  mocks.token.mockReturnValue("fiction-token");
});

describe("graphic design detail service", () => {
  it("maps details, dates and missing optional data", async () => {
    mocks.fetch.mockImplementation(async (url: string) =>
      response(url.endsWith("/history") ? { data: [] } : { data: detail }),
    );
    const result = await getGraphicDesignDetail("7");
    expect(result).toMatchObject({
      id: "7",
      status: "Baru",
      priority: "Tinggi",
      requiredDate: "5 Mar 2026",
      unit: "-",
      assignee: null,
      draft: null,
      history: [],
    });
    expect(mocks.fetch).toHaveBeenCalledWith(
      "/api/v1/design-requests/7",
      expect.objectContaining({ headers: expect.any(Headers) }),
    );
    const headers = mocks.fetch.mock.calls[0][1].headers as Headers;
    expect(headers.get("Authorization")).toBe("Bearer fiction-token");
    expect(headers.get("Accept")).toBe("application/json");
  });
  it("loads and filters officers across pages", async () => {
    mocks.fetch
      .mockResolvedValueOnce(
        response({
          data: {
            data: [
              {
                id: 1,
                nama: "Ayu Fiksi",
                role: "petugas-tik",
                status_user: "Aktif",
                jabatan: "Desainer",
              },
              {
                id: 2,
                nama: "Inactive",
                role: "petugas-tik",
                status_user: "Nonaktif",
                jabatan: "",
              },
            ],
            meta: { last_page: 2 },
          },
        }),
      )
      .mockResolvedValueOnce(
        response({
          data: {
            data: [{ id: 3, nama: "Other", role: "admin", status_user: "Aktif", jabatan: "" }],
            meta: { last_page: 2 },
          },
        }),
      );
    expect(await getDesignOfficerOptions("  AYU ")).toEqual([
      { id: 1, name: "Ayu Fiksi", role: "Desainer", initials: "AF" },
    ]);
    expect(mocks.fetch.mock.calls.map((call) => call[0])).toEqual([
      "/api/v1/users?per_page=100&page=1",
      "/api/v1/users?per_page=100&page=2",
    ]);
  });
  it("orders draft history, numbers the latest draft, and associates revision notes", async () => {
    const attachment = {
      original_name: "fiction.pdf",
      size: 1024,
      mime_type: "application/pdf",
      url: "/fiction.pdf",
    };
    const first = {
      type: "draft",
      id: 1,
      created_at: "2026-02-01",
      notes: null,
      file: attachment,
      uploaded_by: { id: 5, name: "Ayu" },
    };
    const latest = {
      type: "draft",
      id: 2,
      created_at: "2026-02-02",
      notes: "Current",
      file: attachment,
      uploaded_by: { id: 5, name: "Ayu" },
    };
    const events = [
      latest,
      {
        type: "revision",
        id: 3,
        created_at: "2026-02-02",
        design_draft_id: 1,
        revision_note: "Change layout",
        requested_by: { id: 2, name: "Bima" },
      },
      first,
    ];
    mocks.fetch.mockImplementation(async (url: string) =>
      response(
        url.endsWith("/history")
          ? { data: events }
          : {
              data: {
                ...detail,
                status: "perlu_revisi",
                latest_draft: latest,
                latest_revision: { design_draft_id: 2, revision_note: "Change color" },
              },
            },
      ),
    );
    const result = await getGraphicDesignDetail("7");
    expect(result).toMatchObject({
      status: "Perlu Revisi",
      draftNumber: 2,
      revisionNote: "Change color",
      draft: { notes: "Current", file: { name: "fiction.pdf", size: "1.0 KB" } },
      history: [{ number: 1, revisionNote: "Change layout" }],
    });
  });
  it("sends assignment and refreshes the detail", async () => {
    mocks.fetch.mockImplementation(async (url: string, init: RequestInit) =>
      response(
        init.method === "PUT" ? {} : url.endsWith("/history") ? { data: [] } : { data: detail },
      ),
    );
    await assignGraphicDesign("a/b", { priority: "Tinggi", officerId: 3 });
    const [url, init] = mocks.fetch.mock.calls[0];
    expect(url).toBe("/api/v1/design-requests/a%2Fb/assignment");
    expect(init.method).toBe("PUT");
    expect(JSON.parse(init.body)).toEqual({ priority: "tinggi", assigned_officer_id: 3 });
    expect(init.headers.get("Content-Type")).toBe("application/json");
  });
  it("trims rejection notes and refreshes the detail", async () => {
    mocks.fetch.mockImplementation(async (url: string, init: RequestInit) =>
      response(
        init.method === "POST" ? {} : url.endsWith("/history") ? { data: [] } : { data: detail },
      ),
    );
    await rejectGraphicDesign("7", "  Missing details  ");
    expect(mocks.fetch.mock.calls[0][0]).toBe("/api/v1/design-requests/7/rejections");
    expect(JSON.parse(mocks.fetch.mock.calls[0][1].body)).toEqual({
      rejection_note: "Missing details",
    });
  });
  it("uploads a file and trimmed notes using multipart form data", async () => {
    mocks.fetch.mockImplementation(async (url: string, init: RequestInit) =>
      response(
        init.method === "POST" ? {} : url.endsWith("/history") ? { data: [] } : { data: detail },
      ),
    );
    const file = new File(["fiction"], "draft.pdf", { type: "application/pdf" });
    await uploadGraphicDesignDraft("7", { file, notes: "  draft  " });
    const [url, init] = mocks.fetch.mock.calls[0];
    expect(url).toBe("/api/v1/design-requests/7/drafts");
    expect(init.body.get("file")).toBe(file);
    expect(init.body.get("notes")).toBe("draft");
    expect(init.headers.has("Content-Type")).toBe(false);
  });
  it("rejects empty and oversized uploads before making a request", async () => {
    await expect(
      uploadGraphicDesignDraft("7", { file: new File([], "empty.pdf"), notes: "" }),
    ).rejects.toThrow("File draft wajib diunggah.");
    await expect(
      uploadGraphicDesignDraft("7", {
        file: new File([new Uint8Array(10 * 1024 * 1024 + 1)], "large.pdf"),
        notes: "",
      }),
    ).rejects.toThrow("maksimal 10 MB");
    expect(mocks.fetch).not.toHaveBeenCalled();
  });
  it("sends approvals and trimmed revision notes", async () => {
    mocks.fetch.mockResolvedValue(response({}));
    await approveGraphicDesignDraft("7");
    await requestGraphicDesignRevision("7", { notes: "  Change color  " });
    expect(mocks.fetch.mock.calls[0][0]).toBe("/api/v1/design-requests/7/approvals");
    expect(mocks.fetch.mock.calls[1][0]).toBe("/api/v1/design-requests/7/revisions");
    expect(JSON.parse(mocks.fetch.mock.calls[1][1].body)).toEqual({
      revision_note: "Change color",
    });
  });
  it("returns history and final-file responses", async () => {
    mocks.fetch
      .mockResolvedValueOnce(response({ data: [] }))
      .mockResolvedValueOnce(
        response({ final_file_url: "/fiction.pdf", file: { original_name: "fiction.pdf" } }),
      );
    expect(await getGraphicDesignHistory("7")).toEqual([]);
    expect(await getGraphicDesignFinalFile("7")).toMatchObject({ final_file_url: "/fiction.pdf" });
  });
  it("reports validation errors and propagates network failures", async () => {
    mocks.fetch
      .mockResolvedValueOnce(
        response({ errors: { file: ["Invalid file"], notes: ["Invalid notes"] } }, 422),
      )
      .mockRejectedValueOnce(new Error("offline"));
    await expect(approveGraphicDesignDraft("7")).rejects.toThrow("Invalid file\nInvalid notes");
    await expect(getGraphicDesignHistory("7")).rejects.toThrow("offline");
  });
});
