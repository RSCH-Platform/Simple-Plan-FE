// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import type { DashboardStatCard } from "../types/dashboard.types";

const mockNavigate = vi.fn();
const mockOpenNotificationDrawer = vi.fn();
const mockUseAuth = vi.fn();
const mockApiFetch = vi.fn();

vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual<typeof import("react-router-dom")>("react-router-dom");
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock("@/features/notification/utils/notificationEvents", () => ({
  openNotificationDrawer: () => mockOpenNotificationDrawer(),
}));

vi.mock("@/features/auth-login/context/AuthContext", () => ({
  useAuth: () => mockUseAuth(),
}));

vi.mock("@/lib/apiFetch", () => ({
  apiFetch: (...args: unknown[]) => mockApiFetch(...args),
}));

vi.mock("@/features/auth-login/services/authStorage", () => ({
  getToken: () => "test-token",
}));

vi.mock("../components/super-admin/SuperAdminDashboard", () => ({
  default: () => <div data-testid="super-admin-dashboard">Super Admin Dashboard</div>,
}));
vi.mock("../components/manajemen/ManajemenDashboard", () => ({
  default: () => <div data-testid="manajemen-dashboard">Manajemen Dashboard</div>,
}));
vi.mock("../components/koordinator-sarpras/KoordinatorSarprasDashboard", () => ({
  default: () => (
    <div data-testid="koordinator-sarpras-dashboard">Koordinator Sarpras Dashboard</div>
  ),
}));
vi.mock("../components/petugas-tik/PetugasTikDashboard", () => ({
  default: () => <div data-testid="petugas-tik-dashboard">Petugas TIK Dashboard</div>,
}));
vi.mock("../components/petugas-sarpras/PetugasSarprasDashboard", () => ({
  default: () => <div data-testid="petugas-sarpras-dashboard">Petugas Sarpras Dashboard</div>,
}));
vi.mock("../components/user/UserDashboard", () => ({
  default: () => <div data-testid="user-dashboard">User Dashboard</div>,
}));

import StatCard from "../components/super-admin/StatCard";
import DashboardPage from "./DashboardPage";
import { dashboardService, normalizeDashboardVariant } from "../services/dashboardService";

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  cleanup();
});

describe("normalizeDashboardVariant", () => {
  it.each([
    ["super-admin", "super-admin"],
    ["Super Admin", "super-admin"],
    ["management", "management"],
    ["Manajemen", "management"],
    ["koordinator_sarpras", "koordinator-sarpras"],
    ["petugas tik", "petugas-tik"],
    ["petugas-sarpras", "petugas-sarpras"],
    ["user", "user"],
    [undefined, "user"],
    ["unknown-role", "user"],
  ])("maps role %s to %s", (input, expected) => {
    expect(normalizeDashboardVariant(input)).toBe(expected);
  });
});

describe("StatCard", () => {
  it("renders title, value, and subtext then navigates to link on click", () => {
    const card: DashboardStatCard = {
      id: "tiket-baru",
      title: "Tiket Baru",
      value: 12,
      subtext: "Menunggu verifikasi",
      link: "/helpdesk/tik?status=baru",
      isPrimary: true,
    };

    render(
      <MemoryRouter>
        <StatCard card={card} />
      </MemoryRouter>,
    );

    expect(screen.getByText("Tiket Baru")).toBeInTheDocument();
    expect(screen.getByText("12")).toBeInTheDocument();
    expect(screen.getByText("Menunggu verifikasi")).toBeInTheDocument();

    fireEvent.click(screen.getByText("Tiket Baru"));
    expect(mockNavigate).toHaveBeenCalledWith("/helpdesk/tik?status=baru");
  });

  it("shows empty design request subtext when value is 0", () => {
    const card: DashboardStatCard = {
      id: "request-desain",
      title: "Request Desain Baru",
      value: 0,
      subtext: "Dalam antrean pengerjaan",
      link: "/design-graphic/manage-requests?status=Baru",
    };

    render(
      <MemoryRouter>
        <StatCard card={card} />
      </MemoryRouter>,
    );

    expect(screen.getByText("Tidak ada request desain")).toBeInTheDocument();
  });

  it("opens notification drawer when onAction is open-notifications", () => {
    const card: DashboardStatCard = {
      id: "notifikasi-belum-dibaca-user",
      title: "Notifikasi Belum Dibaca",
      value: 3,
      subtext: "Notifikasi menunggu dibuka",
      link: "/notification",
      onAction: "open-notifications",
    };

    render(
      <MemoryRouter>
        <StatCard card={card} />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByText("Notifikasi Belum Dibaca"));
    expect(mockOpenNotificationDrawer).toHaveBeenCalledOnce();
    expect(mockNavigate).not.toHaveBeenCalled();
  });
});

describe("DashboardPage role rendering", () => {
  it.each([
    ["super-admin", "super-admin-dashboard"],
    ["manajemen", "manajemen-dashboard"],
    ["koordinator-sarpras", "koordinator-sarpras-dashboard"],
    ["petugas-tik", "petugas-tik-dashboard"],
    ["petugas-sarpras", "petugas-sarpras-dashboard"],
    ["user", "user-dashboard"],
  ])("renders the correct dashboard for role %s", (role, testId) => {
    mockUseAuth.mockReturnValue({ user: { role } });

    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>,
    );

    expect(screen.getByTestId(testId)).toBeInTheDocument();
  });
});

describe("dashboardService.getDashboardData", () => {
  it("maps summary, charts, maintenances, and notifications for super-admin", async () => {
    mockApiFetch
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: {
              variant: "super-admin",
              summary: {
                jumlah_tiket_baru: 5,
                jumlah_tiket_diproses: 3,
                jumlah_request_desain_baru: 0,
                jumlah_aset_rusak: 2,
                jumlah_jadwal_maintenance_minggu_ini: 4,
              },
              charts: {
                tren_tiket_per_bulan: { "2026-11": 10, "2026-12": 15 },
                komposisi_status_aset: {
                  Digunakan: 20,
                  "Tidak Digunakan": 5,
                  Rusak: 2,
                  Dipinjam: 1,
                },
              },
            },
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: [
              {
                id: 11,
                next_scheduled_date: "2026-12-20T00:00:00Z",
                status: "terjadwal",
                asset_code: { asset_item: { name: "Router IGD" } },
                assigned_officer: { name: "Budi" },
              },
            ],
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: [
              {
                id: 101,
                title: "Tiket baru masuk",
                created_at: new Date().toISOString(),
                is_read: false,
              },
            ],
            unread_count: 1,
          }),
          { status: 200 },
        ),
      );

    const result = await dashboardService.getDashboardData("super-admin");

    expect(result.stats).toHaveLength(5);
    expect(result.stats[0]).toMatchObject({ id: "tiket-baru", value: 5 });
    expect(result.stats[2]).toMatchObject({
      id: "request-desain",
      value: 0,
      subtext: "Tidak ada request desain",
    });
    expect(result.ticketTrends).toEqual([
      { month: "Nov", fullMonth: "November 2026", year: 2026, count: 10 },
      { month: "Des", fullMonth: "Desember 2026", year: 2026, count: 15 },
    ]);
    expect(result.assetStatuses[0]).toMatchObject({ key: "digunakan", count: 20 });
    expect(result.maintenanceSchedules[0]).toMatchObject({
      id: "11",
      assetName: "Router IGD",
      officerName: "Budi",
      status: "Terjadwal",
      date: "2026-12-20",
    });
    expect(result.reminders[0]).toMatchObject({ id: "101", title: "Tiket baru masuk" });
  });

  it("does not fetch maintenance schedules for user role", async () => {
    mockApiFetch
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: { variant: "user", summary: { jumlah_tiket_aktif: 2 } },
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ data: [], unread_count: 4 }), { status: 200 }),
      );

    const result = await dashboardService.getDashboardData("user");

    expect(mockApiFetch).toHaveBeenCalledTimes(2);
    expect(result.stats[0]).toMatchObject({ id: "tiket-saya-aktif-user", value: 2 });
    expect(result.stats[3]).toMatchObject({ id: "notifikasi-belum-dibaca-user", value: 4 });
  });

  it("returns empty dashboard data when request fails", async () => {
    mockApiFetch.mockRejectedValue(new Error("Network error"));

    const result = await dashboardService.getDashboardData("super-admin");

    expect(result.stats.every((s) => s.value === 0)).toBe(true);
    expect(result.ticketTrends).toEqual([]);
    expect(result.assetStatuses).toEqual([]);
    expect(result.maintenanceSchedules).toEqual([]);
    expect(result.reminders).toEqual([]);
  });
});
