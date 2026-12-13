import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  inventoryService,
  mapAssetToForm,
  mapFormToUpdateAsset,
  type AssetDetail,
} from "../../services/inventoryService";
import { initialForm } from "../../constants/inventoryOptions";
const api = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), json: vi.fn() }));
vi.mock("../../services/api", () => ({
  apiGet: api.get,
  apiPost: api.post,
  apiPostJson: api.json,
}));
beforeEach(() => {
  vi.resetAllMocks();
});
const ref = { id: 6, code: 1, name: "Device", created_at: "", updated_at: "" };
const asset: AssetDetail = {
  id: 7,
  asset_uid: "U7",
  asset_code: {
    id: 4,
    full_code: "INV-7",
    sequence_number: 1,
    classification: ref,
    location: ref,
    item: ref,
  },
  detail_item: null,
  serial_number: null,
  brand: null,
  model_specification: null,
  location_detail: null,
  purchase_year: 2024,
  status: "Digunakan",
  condition: "Baik",
  warranty_until: "2026-12-01T00:00:00Z",
  notes: null,
  photo: null,
  calibration_document: null,
  invoice_document: null,
  created_at: "",
  updated_at: "",
};
describe("inventory service", () => {
  it.each([
    ["getClassifications", "/asset-classifications"],
    ["getLocations", "/asset-locations"],
    ["getItems", "/asset-items"],
  ] as const)("fetches %s", async (method, path) => {
    api.get.mockResolvedValue({ data: [ref] });
    expect(await inventoryService[method]()).toEqual([ref]);
    expect(api.get).toHaveBeenCalledWith(path);
  });
  it("encodes detail and update IDs and preserves multipart bodies", async () => {
    const body = new FormData();
    api.get.mockResolvedValue({ data: asset });
    api.post.mockResolvedValue({ data: asset });
    expect(await inventoryService.getAssetById("A/B")).toEqual(asset);
    await inventoryService.updateAsset("A/B", body);
    await inventoryService.createAsset(body);
    expect(api.get).toHaveBeenCalledWith("/assets/A%2FB");
    expect(api.post).toHaveBeenCalledWith("/assets/A%2FB", body);
    expect(api.post).toHaveBeenCalledWith("/assets", body);
  });
  it("creates location and classified item with actual payloads", async () => {
    api.json.mockResolvedValue({ data: ref });
    expect(await inventoryService.createLocation("Ward")).toEqual(ref);
    expect(await inventoryService.createItem(6, "Pump")).toEqual(ref);
    expect(api.json).toHaveBeenCalledWith("/asset-locations", { name: "Ward" });
    expect(api.json).toHaveBeenCalledWith("/asset-items", {
      asset_classification_id: 6,
      name: "Pump",
    });
  });
  it("maps optional fields and date values for editing", () => {
    expect(mapAssetToForm(asset)).toMatchObject({
      classification: "6",
      roomLocation: "6",
      itemName: "6",
      purchaseYear: "2024",
      warrantyUntil: "2026-12-01",
      status: "digunakan",
      condition: "baik",
      detailItem: "",
      invoiceDocument: null,
    });
  });
  it.each([
    { status: "Unknown", condition: "Baik" },
    { status: "Digunakan", condition: "Unknown" },
  ])("rejects unknown status or condition", (values) => {
    expect(() => mapAssetToForm({ ...asset, ...values })).toThrow(
      "Status atau kondisi tidak dikenali",
    );
  });
  it.each([
    ["4", "calibration_document"],
    ["6", "invoice_document"],
  ] as const)("sends the appropriate document for classification %s", (classification, field) => {
    const file = new File(["doc"], "doc.pdf", { type: "application/pdf" });
    const body = mapFormToUpdateAsset({
      ...initialForm,
      classification,
      roomLocation: "2",
      itemName: "3",
      purchaseYear: "2025",
      serialNumber: "  S1 ",
      model: " Pump ",
      description: " Notes ",
      calibrationDocument: file,
      invoiceDocument: file,
    });
    expect(body.get("_method")).toBe("PUT");
    expect(body.get("serial_number")).toBe("S1");
    expect(body.get("notes")).toBe("Notes");
    expect(body.get(field)).toBe(file);
    expect(
      body.has(field === "invoice_document" ? "calibration_document" : "invoice_document"),
    ).toBe(false);
  });
  it("maps status and condition and omits blank detail", () => {
    const body = mapFormToUpdateAsset(
      { ...initialForm, status: "dipinjam", condition: "rusak-berat", detailItem: "  " },
      "6",
    );
    expect(body.get("status")).toBe("Dipinjam");
    expect(body.get("condition")).toBe("Rusak Berat");
    expect(body.has("detail_item")).toBe(false);
    expect(body.get("asset_classification_id")).toBe("6");
  });
});
