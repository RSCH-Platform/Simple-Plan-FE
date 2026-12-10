import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import TambahJadwalForm from "../components/TambahJadwalForm";
import DaftarMaintenancePage from "./DaftarMaintenancePage";
import DetailJadwalMaintenancePage from "./DetailJadwalMaintenancePage";
import { maintenanceService } from "../services/maintenanceService";
import { getUser } from "@/features/auth-login/services/authStorage";
import type { MaintenanceItem } from "../types/maintenance.types";

const mockNavigate = jest.fn();
const mockShowToast = jest.fn();

jest.mock("react-router-dom", () => ({
  ...jest.requireActual("react-router-dom"),
  useNavigate: () => mockNavigate,
}));

jest.mock("@/components/ui/ui-template/UseToast", () => ({
  useToast: () => ({ showToast: mockShowToast }),
}));

jest.mock("@/config/api", () => ({
  API_BASE_URL: "/api/v1",
  BACKEND_URL: "http://127.0.0.1:8000",
}));

jest.mock("../services/maintenanceService", () => ({
  periodOptions: [
    { label: "Mingguan", value: "weekly" },
    { label: "Bulanan", value: "monthly" },
    { label: "3 Bulan", value: "quarterly" },
    { label: "6 Bulan", value: "semiannually" },
    { label: "1 Tahun", value: "yearly" },
  ],
  maintenanceService: {
    getMaintenances: jest.fn(),
    getMaintenanceById: jest.fn(),
    getAssetOptions: jest.fn(),
    getOfficerOptions: jest.fn(),
    createSchedule: jest.fn(),
    toggleActiveStatus: jest.fn(),
  },
}));

jest.mock("@/features/auth-login/services/authStorage", () => ({
  getUser: jest.fn(),
  getToken: jest.fn(() => "mock-token"),
  clearAuth: jest.fn(),
}));

const sampleMaintenanceItem: MaintenanceItem = {
  id: "1",
  assetCodeId: 10,
  nomorInventaris: "6/2/1/21/2020",
  namaBarang: "Wi-Fi Router",
  klasifikasi: "Alat IT",
  lokasiRuangan: "Ruang IT",
  lokasi: "Gedung Utama",
  jenisPemeliharaan: "Pembersihan rutin",
  periode: "Bulanan",
  tanggalJadwal: "25 Des 2026",
  tanggalJadwalRaw: "2026-12-25",
  petugas: "Haris Arifin, S.Kom",
  status: "Terjadwal",
  isActive: true,
  hasilMaintenance: {
    uraianPekerjaan: "Cek koneksi dan bersihkan debu",
    hasilPemeliharaan: "Normal",
    kondisiPasca: "Baik",
    waktuMulai: "25 Des 2026, 09:00",
    waktuSelesai: "25 Des 2026, 10:00",
    fotoHasil: {
      namaFile: "foto_router.jpg",
      ukuranFile: "240 KB",
      url: "https://example.com/storage/maintenance_photos/foto_router.jpg",
    },
  },
};

describe("Maintenance - Testing Level 1 & Level 2", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (getUser as jest.Mock).mockReturnValue({
      id: 1,
      nama: "Super Admin",
      unit_user: "IT",
      jabatan: "Admin",
      role: "super-admin",
      status_user: "Aktif",
    });
  });

  afterEach(() => {
    cleanup();
  });

  describe("1. DaftarMaintenancePage", () => {
    describe("Level 1: Unit Testing (UI Rendering & Hak Akses)", () => {
      it("merender judul halaman, input pencarian, dan tombol Tambah Jadwal untuk super-admin", async () => {
        (maintenanceService.getMaintenances as jest.Mock).mockResolvedValue([]);

        render(
          <MemoryRouter>
            <DaftarMaintenancePage />
          </MemoryRouter>,
        );

        expect(screen.getAllByText("Daftar Maintenance").length).toBeGreaterThan(0);
        expect(
          screen.getByPlaceholderText("Cari nomor inventaris, ID, atau nama barang..."),
        ).toBeInTheDocument();
        expect(screen.getAllByRole("button", { name: /Tambah Jadwal/i }).length).toBeGreaterThan(0);

        await waitFor(() => {
          expect(maintenanceService.getMaintenances).toHaveBeenCalled();
        });
      });

      it("menyembunyikan tombol Tambah Jadwal untuk role manajemen", async () => {
        (getUser as jest.Mock).mockReturnValue({
          id: 2,
          nama: "Manajemen",
          unit_user: "Manajemen",
          jabatan: "Direktur",
          role: "manajemen",
          status_user: "Aktif",
        });
        (maintenanceService.getMaintenances as jest.Mock).mockResolvedValue([]);

        render(
          <MemoryRouter>
            <DaftarMaintenancePage />
          </MemoryRouter>,
        );

        expect(screen.queryByRole("button", { name: /Tambah Jadwal/i })).toBeNull();
        await waitFor(() => {
          expect(maintenanceService.getMaintenances).toHaveBeenCalled();
        });
      });
    });

    describe("Level 2: Integration Testing (Interaksi & API)", () => {
      it("menampilkan daftar jadwal dari API dan memanggil ulang saat search diubah", async () => {
        (maintenanceService.getMaintenances as jest.Mock).mockResolvedValue([
          sampleMaintenanceItem,
        ]);

        render(
          <MemoryRouter>
            <DaftarMaintenancePage />
          </MemoryRouter>,
        );

        await waitFor(() => {
          expect(screen.getAllByText("Wi-Fi Router").length).toBeGreaterThan(0);
        });
        expect(screen.getAllByText("6/2/1/21/2020").length).toBeGreaterThan(0);

        const searchInput = screen.getByPlaceholderText(
          "Cari nomor inventaris, ID, atau nama barang...",
        ) as HTMLInputElement;
        fireEvent.change(searchInput, { target: { value: "Router" } });

        await waitFor(() => {
          expect(maintenanceService.getMaintenances).toHaveBeenLastCalledWith(
            "Router",
            expect.any(Object),
          );
        });
      });
    });
  });

  describe("2. TambahJadwalForm", () => {
    describe("Level 1 & Level 2: Opsi API & Validasi Form", () => {
      it("memuat opsi aset dan petugas lalu menampilkan validasi saat form disubmit kosong", async () => {
        (maintenanceService.getAssetOptions as jest.Mock).mockResolvedValue([
          {
            id: 1,
            assetCodeId: 10,
            fullCode: "6/2/1/21/2020",
            itemName: "Wi-Fi Router",
            roomLocation: "Ruang IT",
            locationDetail: "Gedung Utama",
            displayLabel: "6/2/1/21/2020 - Wi-Fi Router",
          },
        ]);
        (maintenanceService.getOfficerOptions as jest.Mock).mockResolvedValue([
          {
            id: 89,
            name: "Haris Arifin, S.Kom",
            role: "Petugas TIK",
            displayLabel: "Haris Arifin, S.Kom (Petugas TIK)",
          },
        ]);

        render(<TambahJadwalForm />);

        await waitFor(() => {
          expect(maintenanceService.getAssetOptions).toHaveBeenCalled();
          expect(maintenanceService.getOfficerOptions).toHaveBeenCalled();
        });

        fireEvent.click(screen.getByRole("button", { name: "Simpan" }));

        expect(await screen.findByText("Aset wajib dipilih!")).toBeInTheDocument();
        expect(screen.getByText("Periode wajib dipilih!")).toBeInTheDocument();
        expect(screen.getByText("Tanggal jadwal wajib diisi!")).toBeInTheDocument();
        expect(screen.getByText("Petugas wajib dipilih!")).toBeInTheDocument();
        expect(maintenanceService.createSchedule).not.toHaveBeenCalled();
      });
    });
  });

  describe("3. DetailJadwalMaintenancePage", () => {
    describe("Level 1 & Level 2: Detail Jadwal & Hak Akses Tombol", () => {
      it("menampilkan detail jadwal beserta foto hasil pemeliharaan untuk super-admin", async () => {
        (maintenanceService.getMaintenanceById as jest.Mock).mockResolvedValue(
          sampleMaintenanceItem,
        );

        render(
          <MemoryRouter initialEntries={["/maintenance/1"]}>
            <Routes>
              <Route path="/maintenance/:id" element={<DetailJadwalMaintenancePage />} />
            </Routes>
          </MemoryRouter>,
        );

        await waitFor(() => {
          expect(screen.getAllByText("Wi-Fi Router").length).toBeGreaterThan(0);
        });
        expect(screen.getByText("foto_router.jpg")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Nonaktifkan" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: /Edit Data/i })).toBeInTheDocument();
      });

      it("menampilkan tombol Catat Hasil untuk role petugas-tik", async () => {
        (getUser as jest.Mock).mockReturnValue({
          id: 89,
          nama: "Haris Arifin, S.Kom",
          unit_user: "IT",
          jabatan: "Petugas TIK",
          role: "petugas-tik",
          status_user: "Aktif",
        });
        (maintenanceService.getMaintenanceById as jest.Mock).mockResolvedValue(
          sampleMaintenanceItem,
        );

        render(
          <MemoryRouter initialEntries={["/maintenance/1"]}>
            <Routes>
              <Route path="/maintenance/:id" element={<DetailJadwalMaintenancePage />} />
            </Routes>
          </MemoryRouter>,
        );

        await waitFor(() => {
          expect(screen.getByRole("button", { name: /Catat Hasil/i })).toBeInTheDocument();
        });
        expect(screen.queryByRole("button", { name: /Edit Data/i })).toBeNull();
      });
    });
  });
});
