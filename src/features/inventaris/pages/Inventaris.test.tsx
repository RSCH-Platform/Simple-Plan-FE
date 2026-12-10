// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import InventarisSarprasListPage from "./InventarisSarprasListPage";
import InventarisTikDetailPage from "./InventarisTikDetailPage";
import InventarisTikListPage from "./InventarisTikListPage";
import {
  getAssetClassifications,
  getAssetDetail,
  getAssetLocations,
  getAssets,
} from "../services/inventarisApi";
import { getUser } from "@/features/auth-login/services/authStorage";
import type { ApiAsset } from "../types/inventaris";

const mockNavigate = vi.fn();

vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual<typeof import("react-router-dom")>("react-router-dom");
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock("../services/inventarisApi", async () => {
  const actual = await vi.importActual<typeof import("../services/inventarisApi")>(
    "../services/inventarisApi",
  );
  return {
    ...actual,
    getAssets: vi.fn(),
    getAssetDetail: vi.fn(),
    getAssetLocations: vi.fn(),
    getAssetClassifications: vi.fn(),
    exportBulkAssetLabels: vi.fn(),
    getAssetQrCodeSvg: vi.fn(),
  };
});

vi.mock("@/features/auth-login/services/authStorage", () => ({
  getUser: vi.fn(),
  getToken: vi.fn(() => "mock-token"),
  clearAuth: vi.fn(),
}));

const sampleTikAsset: ApiAsset = {
  id: 1,
  asset_uid: "uid-tik-1",
  asset_type: "TIK",
  brand: "MikroTik",
  model_specification: "RB4011",
  serial_number: "SN-MT-001",
  purchase_year: 2026,
  status: "Digunakan",
  condition: "Baik",
  asset_code: {
    id: 10,
    full_code: "AST-TIK-2026-0001",
    sequence_number: 1,
    classification: { id: 6, code: 6, name: "Alat IT" },
    location: { id: 2, code: 2, name: "Ruang IT" },
    item: { id: 9, code: 9, name: "Router" },
  },
  invoice_document: {
    original_name: "invoice-router.pdf",
    mime_type: "application/pdf",
    size: 102400,
    url: "https://example.com/invoice-router.pdf",
  },
};

const sampleSarprasAsset: ApiAsset = {
  id: 2,
  asset_uid: "uid-sarpras-2",
  asset_type: "Sarpras",
  brand: "Paramount",
  model_specification: "Electric Bed",
  purchase_year: 2025,
  status: "Digunakan",
  condition: "Baik",
  asset_code: {
    id: 20,
    full_code: "AST-SAR-2025-0002",
    sequence_number: 2,
    classification: { id: 4, code: 4, name: "Alat Medis" },
    location: { id: 1, code: 1, name: "IGD" },
    item: { id: 1, code: 1, name: "Bed Pasien" },
  },
};

const emptyMeta = {
  current_page: 1,
  from: 0,
  last_page: 1,
  per_page: 15,
  to: 0,
  total: 0,
};

describe("Inventaris - Testing Level 1 & Level 2", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getUser).mockReturnValue({
      id: 1,
      nama: "Super Admin",
      unit_user: "IT",
      jabatan: "Admin",
      role: "super-admin",
      status_user: "Aktif",
    });
    vi.mocked(getAssetLocations).mockResolvedValue([]);
    vi.mocked(getAssetClassifications).mockResolvedValue([]);
  });

  afterEach(() => {
    cleanup();
  });

  describe("1. InventarisTikListPage", () => {
    describe("Level 1: Unit Testing (UI Rendering & Hak Akses)", () => {
      it("merender tombol Unduh Label Massal dan Tambah Aset untuk super-admin", async () => {
        vi.mocked(getAssets).mockResolvedValue({ data: [], meta: emptyMeta });

        render(
          <MemoryRouter>
            <InventarisTikListPage />
          </MemoryRouter>,
        );

        expect(screen.getAllByText("Daftar Inventaris TIK").length).toBeGreaterThan(0);
        expect(screen.getByPlaceholderText("Cari data...")).toBeInTheDocument();
        expect(
          screen.getAllByRole("button", { name: /Unduh Label Massal/i }).length,
        ).toBeGreaterThan(0);
        expect(screen.getAllByRole("button", { name: /Tambah Aset/i }).length).toBeGreaterThan(0);

        await waitFor(() => {
          expect(screen.getByText("Data aset tidak ditemukan!")).toBeInTheDocument();
        });
      });

      it("menyembunyikan tombol Unduh Label Massal dan Tambah Aset untuk manajemen", async () => {
        vi.mocked(getUser).mockReturnValue({
          id: 2,
          nama: "Manajemen RS",
          unit_user: "Manajemen",
          jabatan: "Direktur",
          role: "manajemen",
          status_user: "Aktif",
        });
        vi.mocked(getAssets).mockResolvedValue({ data: [], meta: emptyMeta });

        render(
          <MemoryRouter>
            <InventarisTikListPage />
          </MemoryRouter>,
        );

        expect(screen.queryByRole("button", { name: /Unduh Label Massal/i })).toBeNull();
        expect(screen.queryByRole("button", { name: /Tambah Aset/i })).toBeNull();

        await waitFor(() => {
          expect(getAssets).toHaveBeenCalled();
        });
      });
    });

    describe("Level 2: Integration Testing (Interaksi & API)", () => {
      it("menampilkan daftar aset TIK dari API dan memanggil ulang saat search diubah", async () => {
        vi.mocked(getAssets).mockResolvedValue({
          data: [sampleTikAsset],
          meta: { ...emptyMeta, from: 1, to: 1, total: 1 },
        });

        render(
          <MemoryRouter>
            <InventarisTikListPage />
          </MemoryRouter>,
        );

        await waitFor(() => {
          expect(screen.getAllByText("AST-TIK-2026-0001").length).toBeGreaterThan(0);
        });
        expect(screen.getAllByText("Router").length).toBeGreaterThan(0);
        expect(getAssets).toHaveBeenCalledWith(
          expect.objectContaining({ asset_type: "TIK", page: 1 }),
        );

        const searchInput = screen.getByPlaceholderText("Cari data...") as HTMLInputElement;
        fireEvent.change(searchInput, { target: { value: "Router" } });

        await waitFor(() => {
          expect(getAssets).toHaveBeenLastCalledWith(
            expect.objectContaining({ asset_type: "TIK", search: "Router", page: 1 }),
          );
        });
      });
    });
  });

  describe("2. InventarisSarprasListPage", () => {
    describe("Level 1 & Level 2: Unit & Integration Testing", () => {
      it("menyembunyikan Tambah Aset untuk petugas-sarpras dan menampilkan aset Sarpras dari API", async () => {
        vi.mocked(getUser).mockReturnValue({
          id: 3,
          nama: "Petugas Sarpras",
          unit_user: "Sarpras",
          jabatan: "Teknisi",
          role: "petugas-sarpras",
          status_user: "Aktif",
        });
        vi.mocked(getAssets).mockResolvedValue({
          data: [sampleSarprasAsset],
          meta: { ...emptyMeta, from: 1, to: 1, total: 1 },
        });

        render(
          <MemoryRouter>
            <InventarisSarprasListPage />
          </MemoryRouter>,
        );

        expect(screen.getAllByText("Daftar Inventaris Sarpras").length).toBeGreaterThan(0);
        expect(screen.queryByRole("button", { name: /Tambah Aset/i })).toBeNull();

        await waitFor(() => {
          expect(screen.getAllByText("AST-SAR-2025-0002").length).toBeGreaterThan(0);
        });
        expect(screen.getAllByText("Bed Pasien").length).toBeGreaterThan(0);
        expect(getAssets).toHaveBeenCalledWith(
          expect.objectContaining({ asset_type: "Sarpras", page: 1 }),
        );
      });
    });
  });

  describe("3. InventarisTikDetailPage", () => {
    describe("Level 1 & Level 2: Detail Aset & Hak Akses Label", () => {
      it("menampilkan detail aset beserta dokumen invoice dari API", async () => {
        vi.mocked(getAssetDetail).mockResolvedValue(sampleTikAsset);

        render(
          <MemoryRouter initialEntries={["/inventaris/tik/1"]}>
            <Routes>
              <Route path="/inventaris/tik/:id" element={<InventarisTikDetailPage />} />
            </Routes>
          </MemoryRouter>,
        );

        await waitFor(() => {
          expect(screen.getAllByText("AST-TIK-2026-0001").length).toBeGreaterThan(0);
        });
        expect(screen.getAllByText("invoice-router.pdf").length).toBeGreaterThan(0);
        expect(screen.getAllByRole("button", { name: /Cetak Label/i }).length).toBeGreaterThan(0);
      });

      it("menyembunyikan tombol Cetak Label pada halaman detail untuk role manajemen", async () => {
        vi.mocked(getUser).mockReturnValue({
          id: 2,
          nama: "Manajemen RS",
          unit_user: "Manajemen",
          jabatan: "Direktur",
          role: "manajemen",
          status_user: "Aktif",
        });
        vi.mocked(getAssetDetail).mockResolvedValue(sampleTikAsset);

        render(
          <MemoryRouter initialEntries={["/inventaris/tik/1"]}>
            <Routes>
              <Route path="/inventaris/tik/:id" element={<InventarisTikDetailPage />} />
            </Routes>
          </MemoryRouter>,
        );

        await waitFor(() => {
          expect(screen.getAllByText("AST-TIK-2026-0001").length).toBeGreaterThan(0);
        });
        expect(screen.queryByRole("button", { name: /Cetak Label/i })).toBeNull();
      });
    });
  });
});
