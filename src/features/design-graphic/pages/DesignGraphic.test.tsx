// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import BuatRequestDesainPage from "./BuatRequestDesainPage";
import KelolaRequestPage from "./KelolaRequestPage";
import RequestSayaPage from "./RequestSayaPage";
import TugasDesainPage from "./TugasDesainPage";
import { designGraphicService } from "../services/designGraphicService";
import { getUser } from "@/features/auth-login/services/authStorage";

const mockNavigate = vi.fn();

vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual<typeof import("react-router-dom")>("react-router-dom");
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock("../services/designGraphicService", () => ({
  DESIGN_STATUS_LIST: [
    "Baru",
    "Ditugaskan",
    "Menunggu Persetujuan",
    "Perlu Revisi",
    "Selesai",
    "Ditolak",
  ],
  designGraphicService: {
    getRequests: vi.fn(),
    createRequest: vi.fn(),
  },
}));

vi.mock("@/features/auth-login/services/authStorage", () => ({
  getUser: vi.fn(),
  getToken: vi.fn(() => "mock-token"),
}));

const mockMeta = {
  current_page: 1,
  from: 1,
  last_page: 1,
  per_page: 15,
  to: 1,
  total: 1,
};

describe("Desain Grafis - Testing Level 1 & Level 2", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getUser).mockReturnValue({
      id: 10,
      nama: "Kavin Pratama",
      unit_user: "IT",
      jabatan: "Staff IT",
      role: "super-admin",
      status_user: "Aktif",
    });
  });

  afterEach(() => {
    cleanup();
  });

  describe("1. RequestSayaPage", () => {
    describe("Level 1: Unit Testing (UI Rendering)", () => {
      it("merender input pencarian dan tombol Buat Request", async () => {
        vi.mocked(designGraphicService.getRequests).mockResolvedValue({
          data: [],
          meta: { ...mockMeta, total: 0 },
        });

        render(
          <MemoryRouter>
            <RequestSayaPage />
          </MemoryRouter>,
        );

        expect(
          screen.getAllByPlaceholderText("Cari nomor atau judul request...").length,
        ).toBeGreaterThan(0);
        expect(screen.getAllByRole("button", { name: /Buat Request/i }).length).toBeGreaterThan(0);

        await waitFor(() => {
          expect(screen.getAllByText("Data request tidak ditemukan!").length).toBeGreaterThan(0);
        });
      });
    });

    describe("Level 2: Integration Testing (Interaksi & API)", () => {
      it("menampilkan daftar request saya dari API mock", async () => {
        vi.mocked(designGraphicService.getRequests).mockResolvedValue({
          data: [
            {
              id: "1",
              nomorRequest: "#REQ-DG2026001",
              judulRequest: "Banner Cuci Tangan IGD",
              jenisDesain: "Banner",
              deskripsiKebutuhan: "Ukuran 60x160 cm",
              unit: "IGD",
              namaPemohon: "Kavin Pratama",
              tanggalDibutuhkan: "20 Des 2026",
              status: "Baru",
            },
          ],
          meta: mockMeta,
        });

        render(
          <MemoryRouter>
            <RequestSayaPage />
          </MemoryRouter>,
        );

        await waitFor(() => {
          expect(screen.getAllByText("Banner Cuci Tangan IGD").length).toBeGreaterThan(0);
        });
        expect(designGraphicService.getRequests).toHaveBeenCalledWith(
          expect.objectContaining({ scope: "mine", page: 1 }),
        );
      });

      it("memanggil API ulang saat input pencarian diubah", async () => {
        vi.mocked(designGraphicService.getRequests).mockResolvedValue({
          data: [],
          meta: { ...mockMeta, total: 0 },
        });

        render(
          <MemoryRouter>
            <RequestSayaPage />
          </MemoryRouter>,
        );

        const searchInput = screen.getAllByPlaceholderText(
          "Cari nomor atau judul request...",
        )[0] as HTMLInputElement;

        fireEvent.change(searchInput, { target: { value: "Brosur" } });

        expect(searchInput.value).toBe("Brosur");
        await waitFor(() => {
          expect(designGraphicService.getRequests).toHaveBeenLastCalledWith(
            expect.objectContaining({ scope: "mine", search: "Brosur", page: 1 }),
          );
        });
      });
    });
  });

  describe("2. BuatRequestDesainPage", () => {
    describe("Level 1: Unit Testing (UI Rendering)", () => {
      it("merender form buat request dengan data pemohon otomatis", () => {
        render(
          <MemoryRouter>
            <BuatRequestDesainPage />
          </MemoryRouter>,
        );

        expect(screen.getByText("Buat Request")).toBeInTheDocument();
        expect(
          screen.getByPlaceholderText("Contoh: Poster Kegiatan Vaksinasi"),
        ).toBeInTheDocument();
        expect(screen.getByPlaceholderText("Contoh: Poster")).toBeInTheDocument();
        expect(screen.getByDisplayValue("Kavin Pratama")).toBeDisabled();
        expect(screen.getByDisplayValue("IT")).toBeDisabled();
        expect(screen.getByRole("button", { name: /Kirim Request/i })).toBeInTheDocument();
      });
    });

    describe("Level 2: Integration Testing (Interaksi & API)", () => {
      it("menampilkan pesan validasi saat form disubmit kosong", async () => {
        render(
          <MemoryRouter>
            <BuatRequestDesainPage />
          </MemoryRouter>,
        );

        fireEvent.click(screen.getByRole("button", { name: /Kirim Request/i }));

        expect(await screen.findByText("Judul request wajib diisi!")).toBeInTheDocument();
        expect(screen.getByText("Jenis desain wajib diisi!")).toBeInTheDocument();
        expect(screen.getByText("Deskripsi kebutuhan wajib diisi!")).toBeInTheDocument();
        expect(screen.getByText("Tanggal wajib diisi!")).toBeInTheDocument();
        expect(designGraphicService.createRequest).not.toHaveBeenCalled();
      });

      it("mengirim payload ke createRequest saat input valid dan menampilkan banner sukses", async () => {
        vi.mocked(designGraphicService.createRequest).mockResolvedValue({
          id: "99",
          nomorRequest: "#REQ-DG2026099",
          judulRequest: "Poster Vaksinasi",
          jenisDesain: "Poster",
          deskripsiKebutuhan: "Ukuran A3",
          unit: "IT",
          namaPemohon: "Kavin Pratama",
          tanggalDibutuhkan: "31 Des 2099",
          status: "Baru",
        });

        render(
          <MemoryRouter>
            <BuatRequestDesainPage />
          </MemoryRouter>,
        );

        fireEvent.change(screen.getByPlaceholderText("Contoh: Poster Kegiatan Vaksinasi"), {
          target: { value: "Poster Vaksinasi" },
        });
        fireEvent.change(screen.getByPlaceholderText("Contoh: Poster"), {
          target: { value: "Poster" },
        });
        fireEvent.change(
          screen.getByPlaceholderText("Jelaskan detail kebutuhan desain, ukuran, dll"),
          { target: { value: "Ukuran A3" } },
        );
        fireEvent.change(screen.getByPlaceholderText("mm/dd/yyyy"), {
          target: { value: "2099-12-31" },
        });

        fireEvent.click(screen.getByRole("button", { name: /Kirim Request/i }));

        await waitFor(() => {
          expect(designGraphicService.createRequest).toHaveBeenCalledWith(
            expect.objectContaining({
              judulRequest: "Poster Vaksinasi",
              jenisDesain: "Poster",
              deskripsiKebutuhan: "Ukuran A3",
              tanggalDibutuhkan: "2099-12-31",
              namaPemohon: "Kavin Pratama",
              unit: "IT",
            }),
          );
        });

        expect(
          await screen.findByText("Request desain berhasil dikirim! Mengalihkan..."),
        ).toBeInTheDocument();
      });
    });
  });

  describe("3. KelolaRequestPage & Rekap Desain", () => {
    describe("Level 1: Unit Testing (UI Rendering)", () => {
      it("menampilkan judul Rekap Desain Grafis untuk role manajemen", async () => {
        vi.mocked(getUser).mockReturnValue({
          id: 2,
          nama: "Direktur RS",
          unit_user: "Manajemen",
          jabatan: "Manajemen",
          role: "manajemen",
          status_user: "Aktif",
        });
        vi.mocked(designGraphicService.getRequests).mockResolvedValue({
          data: [],
          meta: { ...mockMeta, total: 0 },
        });

        render(
          <MemoryRouter>
            <KelolaRequestPage />
          </MemoryRouter>,
        );

        expect(screen.getAllByText("Rekap Desain Grafis").length).toBeGreaterThan(0);
        await waitFor(() => {
          expect(designGraphicService.getRequests).toHaveBeenCalledWith(
            expect.objectContaining({ scope: "all" }),
          );
        });
      });
    });

    describe("Level 2: Integration Testing (Interaksi & API)", () => {
      it("menampilkan daftar semua request dari API pada halaman Kelola Request", async () => {
        vi.mocked(designGraphicService.getRequests).mockResolvedValue({
          data: [
            {
              id: "2",
              nomorRequest: "#REQ-DG2026002",
              judulRequest: "Brosur Rawat Inap VIP",
              jenisDesain: "Brosur",
              deskripsiKebutuhan: "Lipat 3",
              unit: "Radiologi",
              namaPemohon: "Budi",
              tanggalDibutuhkan: "22 Des 2026",
              status: "Ditugaskan",
            },
          ],
          meta: mockMeta,
        });

        render(
          <MemoryRouter>
            <KelolaRequestPage />
          </MemoryRouter>,
        );

        await waitFor(() => {
          expect(screen.getAllByText("Brosur Rawat Inap VIP").length).toBeGreaterThan(0);
        });
      });
    });
  });

  describe("4. TugasDesainPage", () => {
    describe("Level 1 & Level 2: Unit & Integration Testing", () => {
      it("mengambil dan menampilkan daftar tugas desain yang ditugaskan", async () => {
        vi.mocked(designGraphicService.getRequests).mockResolvedValue({
          data: [
            {
              id: "3",
              nomorRequest: "#REQ-DG2026003",
              judulRequest: "X Banner Hari Kesehatan",
              jenisDesain: "X Banner",
              deskripsiKebutuhan: "60x160 cm",
              unit: "Promkes",
              namaPemohon: "Siti",
              tanggalDibutuhkan: "25 Des 2026",
              status: "Ditugaskan",
            },
          ],
          meta: mockMeta,
        });

        render(
          <MemoryRouter>
            <TugasDesainPage />
          </MemoryRouter>,
        );

        expect(screen.getAllByText("Tugas Desain").length).toBeGreaterThan(0);
        await waitFor(() => {
          expect(screen.getAllByText("X Banner Hari Kesehatan").length).toBeGreaterThan(0);
        });
        expect(designGraphicService.getRequests).toHaveBeenCalledWith(
          expect.objectContaining({ scope: "assigned", page: 1 }),
        );
      });
    });
  });
});
