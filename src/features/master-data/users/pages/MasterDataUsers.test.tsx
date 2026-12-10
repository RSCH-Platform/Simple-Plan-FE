import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import UserFormModal from "../components/UserFormModal";
import UserSuccessModal from "../components/UserSuccessModal";
import UserListPage from "./UserListPage";
import { createUser, getRoles, getUnits, getUsers } from "../services/userApi";

const mockNavigate = jest.fn();

jest.mock("react-router-dom", () => ({
  ...jest.requireActual("react-router-dom"),
  useNavigate: () => mockNavigate,
}));

jest.mock("../services/userApi", () => ({
  ...jest.requireActual("../services/userApi"),
  getUsers: jest.fn(),
  getUnits: jest.fn(),
  getRoles: jest.fn(),
  createUser: jest.fn(),
  updateUser: jest.fn(),
}));

describe("Master Data User - Testing Level 1 & Level 2", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  describe("1. UserListPage", () => {
    describe("Level 1: Unit Testing (UI Rendering)", () => {
      it("merender judul halaman, input pencarian, dan tombol Tambah Pengguna", async () => {
        (getUsers as jest.Mock).mockResolvedValue({
          success: true,
          message: "OK",
          data: [],
          links: {},
          meta: { current_page: 1, last_page: 1, per_page: 15, total: 0 },
        });
        (getUnits as jest.Mock).mockResolvedValue([]);

        render(
          <MemoryRouter>
            <UserListPage />
          </MemoryRouter>,
        );

        expect(screen.getByText("Daftar Pengguna Sistem")).toBeInTheDocument();
        expect(screen.getByPlaceholderText("Cari data...")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: /Tambah Pengguna/i })).toBeInTheDocument();

        await waitFor(() => {
          expect(screen.getByText("User tidak ditemukan!")).toBeInTheDocument();
        });
      });
    });

    describe("Level 2: Integration Testing (Interaksi & API)", () => {
      it("menampilkan data user dari API mock ke dalam tabel", async () => {
        (getUsers as jest.Mock).mockResolvedValue({
          success: true,
          message: "OK",
          data: [
            {
              id: 1,
              nama: "Budi Santoso",
              nip: "198804122019031002",
              unit_user: "IT Support",
              jabatan: "Staff IT",
              role: "petugas-tik",
              no_hp: "081234567890",
              status_user: "Aktif",
              alasan_nonaktif: null,
              riwayat_status_akun: [],
            },
          ],
          links: {},
          meta: { current_page: 1, last_page: 1, per_page: 15, total: 1 },
        });
        (getUnits as jest.Mock).mockResolvedValue([{ id: 1, name: "IT Support" }]);

        render(
          <MemoryRouter>
            <UserListPage />
          </MemoryRouter>,
        );

        await waitFor(() => {
          expect(screen.getAllByText(/Budi Santoso/i).length).toBeGreaterThan(0);
        });
        expect(screen.getAllByText(/IT Support/i).length).toBeGreaterThan(0);
      });

      it("mengubah input pencarian dan memanggil getUsers dengan filter search", async () => {
        (getUsers as jest.Mock).mockResolvedValue({
          success: true,
          message: "OK",
          data: [],
          links: {},
          meta: { current_page: 1, last_page: 1, per_page: 15, total: 0 },
        });
        (getUnits as jest.Mock).mockResolvedValue([]);

        render(
          <MemoryRouter>
            <UserListPage />
          </MemoryRouter>,
        );

        const searchInput = screen.getByPlaceholderText("Cari data...") as HTMLInputElement;
        fireEvent.change(searchInput, { target: { value: "Budi" } });

        expect(searchInput.value).toBe("Budi");
        await waitFor(() => {
          expect(getUsers).toHaveBeenLastCalledWith(
            expect.objectContaining({
              page: 1,
              "filter[search]": "Budi",
            }),
          );
        });
      });
    });
  });

  describe("2. UserFormModal", () => {
    describe("Level 1: Unit Testing (UI Rendering)", () => {
      it("tidak merender modal saat isOpen bernilai false", () => {
        const { container } = render(
          <UserFormModal isOpen={false} onClose={jest.fn()} onSuccess={jest.fn()} />,
        );
        expect(container.firstChild).toBeNull();
      });

      it("merender form Tambah User saat isOpen bernilai true", async () => {
        (getUnits as jest.Mock).mockResolvedValue([{ id: 1, name: "IT" }]);
        (getRoles as jest.Mock).mockResolvedValue(["user", "petugas-tik"]);

        render(<UserFormModal isOpen={true} onClose={jest.fn()} onSuccess={jest.fn()} />);

        expect(screen.getByText("Tambah User")).toBeInTheDocument();
        expect(screen.getByPlaceholderText("Contoh: dr. Budi Santoso, Sp.PD")).toBeInTheDocument();
        expect(screen.getByPlaceholderText("Contoh: 198804122019031002")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Simpan" })).toBeInTheDocument();

        await waitFor(() => {
          expect(getUnits).toHaveBeenCalled();
          expect(getRoles).toHaveBeenCalled();
        });
      });
    });

    describe("Level 2: Integration Testing (Interaksi & API)", () => {
      it("menampilkan validasi saat disubmit kosong dan memanggil createUser saat valid", async () => {
        const onSuccess = jest.fn();
        (getUnits as jest.Mock).mockResolvedValue([{ id: 1, name: "IT" }]);
        (getRoles as jest.Mock).mockResolvedValue(["user", "petugas-tik"]);
        (createUser as jest.Mock).mockResolvedValue({
          id: 99,
          nama: "Siti Aminah",
          nip: "199001012020012001",
          unit_user: "IT",
          jabatan: "Staff IT",
          role: "petugas-tik",
          no_hp: "081234567890",
          status_user: "Aktif",
          alasan_nonaktif: null,
          riwayat_status_akun: [],
        });

        render(<UserFormModal isOpen={true} onClose={jest.fn()} onSuccess={onSuccess} />);

        await waitFor(() => {
          expect(screen.getByRole("option", { name: "IT" })).toBeInTheDocument();
        });

        // Submit kosong -> tampilkan pesan validasi
        fireEvent.click(screen.getByRole("button", { name: "Simpan" }));
        expect(screen.getByText("Nama lengkap wajib diisi!")).toBeInTheDocument();
        expect(screen.getByText("NIP wajib diisi!")).toBeInTheDocument();
        expect(createUser).not.toHaveBeenCalled();

        // Isi semua field dengan valid
        fireEvent.change(screen.getByPlaceholderText("Contoh: dr. Budi Santoso, Sp.PD"), {
          target: { value: "Siti Aminah" },
        });
        fireEvent.change(screen.getByPlaceholderText("Contoh: 198804122019031002"), {
          target: { value: "199001012020012001" },
        });
        fireEvent.change(screen.getByPlaceholderText("Masukkan kata sandi akun"), {
          target: { value: "password123" },
        });
        fireEvent.change(screen.getByPlaceholderText("Contoh: Dokter Spesialis Penyakit Dalam"), {
          target: { value: "Staff IT" },
        });
        fireEvent.change(screen.getByPlaceholderText("Contoh: 081234567890"), {
          target: { value: "081234567890" },
        });

        const selects = screen.getAllByRole("combobox");
        fireEvent.change(selects[0], { target: { value: "1" } });
        fireEvent.change(selects[1], { target: { value: "petugas-tik" } });

        fireEvent.click(screen.getByRole("button", { name: "Simpan" }));

        await waitFor(() => {
          expect(createUser).toHaveBeenCalledWith(
            expect.objectContaining({
              nama: "Siti Aminah",
              nip: "199001012020012001",
              unit_id: 1,
              jabatan: "Staff IT",
              no_hp: "081234567890",
              role: "petugas-tik",
            }),
          );
        });
        expect(onSuccess).toHaveBeenCalled();
      });
    });
  });

  describe("3. UserSuccessModal", () => {
    describe("Level 1: Unit Testing (UI Rendering)", () => {
      it("merender judul dan pesan sukses lalu memanggil onClose saat tombol tutup diklik", () => {
        const onClose = jest.fn();
        render(
          <UserSuccessModal
            isOpen={true}
            onClose={onClose}
            title="Berhasil"
            message="User baru berhasil ditambahkan"
          />,
        );

        expect(screen.getByText("Berhasil")).toBeInTheDocument();
        expect(screen.getByText("User baru berhasil ditambahkan")).toBeInTheDocument();

        fireEvent.click(screen.getByRole("button"));
        expect(onClose).toHaveBeenCalledTimes(1);
      });
    });
  });
});
