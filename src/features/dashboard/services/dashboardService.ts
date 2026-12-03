import { apiFetch } from "@/lib/apiFetch";
import { getToken } from "@/features/auth-login/services/authStorage";
import type { NotificationApi } from "@/features/notification/types/notification.types";
import { resolveNotificationUrl } from "@/features/notification/utils/notificationUrl";
import type {
  SuperAdminDashboardData,
  BackendDashboardApiResponse,
  DashboardStatCard,
  DashboardVariant,
  MonthlyTicketTrend,
  AssetStatusItem,
  DashboardMaintenanceItem,
  DashboardReminderItem,
} from "../types/dashboard.types";

interface ApiMaintenanceRawItem {
  id?: number | string;
  maintenance_type?: string;
  asset_name?: string;
  next_scheduled_date?: string;
  status?: string | { value?: string; label?: string };
  asset_code?: {
    full_code?: string;
    asset_item?: { name?: string };
    item?: { name?: string };
  };
  assetCode?: {
    full_code?: string;
    assetItem?: { name?: string };
  };
  assigned_officer?: { name?: string };
  assignedOfficer?: { name?: string };
}

interface ApiNotificationsListResponse {
  data?: NotificationApi[];
  notifications?: NotificationApi[];
  unread_count?: number;
}

function getAuthHeaders(): Record<string, string> {
  const token = getToken();
  return {
    Accept: "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

const FULL_MONTH_NAMES = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

export function normalizeDashboardVariant(role?: string | null): DashboardVariant {
  const normalized = (role || "")
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, "-");

  switch (normalized) {
    case "super-admin":
      return "super-admin";
    case "management":
    case "manajemen":
      return "management";
    case "koordinator-sarpras":
      return "koordinator-sarpras";
    case "petugas-tik":
      return "petugas-tik";
    case "petugas-sarpras":
      return "petugas-sarpras";
    case "user":
      return "user";
    default:
      return "user";
  }
}

function formatRelativeTime(dateString?: string): string {
  if (!dateString) return "Baru saja";
  try {
    const past = new Date(dateString).getTime();
    if (Number.isNaN(past)) return "Baru saja";
    const now = Date.now();
    const diffSec = Math.max(0, Math.floor((now - past) / 1000));
    if (diffSec < 60) return "Baru saja";
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin} menit lalu`;
    const diffHour = Math.floor(diffMin / 60);
    if (diffHour < 24) return `${diffHour} jam lalu`;
    const diffDay = Math.floor(diffHour / 24);
    if (diffDay === 1) return "Kemarin";
    return `${diffDay} hari lalu`;
  } catch {
    return "Baru saja";
  }
}

function parseMaintenanceStatus(
  status?: string | { value?: string; label?: string },
): DashboardMaintenanceItem["status"] {
  const raw =
    typeof status === "object" && status !== null
      ? String(status.value || status.label || "")
      : String(status || "");
  const normalized = raw.trim().toLowerCase();

  if (normalized === "selesai" || normalized === "completed") {
    return "Selesai";
  }
  if (normalized === "terlambat" || normalized === "overdue") {
    return "Terlambat";
  }
  return "Terjadwal";
}

function buildStatsByVariant(
  variant: DashboardVariant,
  summary: BackendDashboardApiResponse["summary"] = {},
  unreadNotifCount = 0,
): DashboardStatCard[] {
  switch (variant) {
    case "super-admin":
      return [
        {
          id: "tiket-baru",
          title: "Tiket Baru",
          value: summary.jumlah_tiket_baru ?? 0,
          subtext: "Menunggu verifikasi",
          link: "/helpdesk/tik?status=baru",
          isPrimary: true,
        },
        {
          id: "tiket-diproses",
          title: "Tiket Diproses",
          value: summary.jumlah_tiket_diproses ?? 0,
          subtext: "Sedang dikerjakan petugas",
          link: "/helpdesk/tik?status=diproses",
        },
        {
          id: "request-desain",
          title: "Request Desain Baru",
          value: summary.jumlah_request_desain_baru ?? 0,
          subtext:
            (summary.jumlah_request_desain_baru ?? 0) === 0
              ? "Tidak ada request desain"
              : "Dalam antrean pengerjaan",
          link: "/design-graphic/manage-requests?status=Baru",
        },
        {
          id: "aset-rusak",
          title: "Aset Rusak",
          value: summary.jumlah_aset_rusak ?? 0,
          subtext: "Menunggu perbaikan",
          link: "/inventaris/tik?status=Rusak",
        },
        {
          id: "maintenance-minggu-ini",
          title: "Jadwal Maintenance Minggu Ini",
          value: summary.jumlah_jadwal_maintenance_minggu_ini ?? 0,
          subtext: "Agenda rutin TIK dan Sarpras",
          link: "/maintenance",
        },
      ];

    case "management":
      return [
        {
          id: "tiket-baru-mgt",
          title: "Tiket Baru",
          value: summary.jumlah_tiket_baru ?? 0,
          subtext: "Menunggu verifikasi",
          link: "/helpdesk?status=baru",
          isPrimary: true,
        },
        {
          id: "tiket-diproses-mgt",
          title: "Tiket Diproses",
          value: summary.jumlah_tiket_diproses ?? 0,
          subtext: "Sedang dikerjakan petugas",
          link: "/helpdesk?status=diproses",
        },
        {
          id: "request-desain-mgt",
          title: "Request Desain Baru",
          value: summary.jumlah_request_desain_baru ?? 0,
          subtext:
            (summary.jumlah_request_desain_baru ?? 0) === 0
              ? "Tidak ada request desain"
              : "Dalam antrean pengerjaan",
          link: "/design-graphic/manage-requests?status=Baru",
        },
        {
          id: "aset-rusak-mgt",
          title: "Aset Rusak",
          value: summary.jumlah_aset_rusak ?? 0,
          subtext: "Menunggu perbaikan",
          link: "/inventaris/tik?status=Rusak",
        },
        {
          id: "maintenance-minggu-ini-mgt",
          title: "Jadwal Maintenance Minggu Ini",
          value: summary.jumlah_jadwal_maintenance_minggu_ini ?? 0,
          subtext: "Agenda rutin TIK dan Sarpras",
          link: "/maintenance",
        },
      ];

    case "koordinator-sarpras":
      return [
        {
          id: "tiket-baru-sarpras",
          title: "Tiket Baru",
          value: summary.jumlah_tiket_sarpras_baru ?? 0,
          subtext: "Menunggu verifikasi",
          link: "/helpdesk/sarpras?status=baru",
          isPrimary: true,
        },
        {
          id: "tiket-diproses-sarpras",
          title: "Tiket Diproses",
          value: summary.jumlah_tiket_sarpras_diproses ?? 0,
          subtext: "Sedang dikerjakan petugas",
          link: "/helpdesk/sarpras?status=diproses",
        },
        {
          id: "aset-rusak-sarpras",
          title: "Aset Rusak",
          value: summary.jumlah_aset_sarpras_rusak ?? 0,
          subtext: "Menunggu perbaikan",
          link: "/inventaris/sarpras?status=Rusak",
        },
        {
          id: "maintenance-minggu-ini-sarpras",
          title: "Jadwal Maintenance Minggu Ini",
          value: summary.jumlah_jadwal_maintenance_minggu_ini ?? 0,
          subtext: "Agenda rutin Sarpras",
          link: "/maintenance",
        },
      ];

    case "petugas-tik":
      return [
        {
          id: "tiket-ditugaskan-tik",
          title: "Tiket Ditugaskan",
          value: summary.jumlah_tiket_ditugaskan ?? 0,
          subtext: "Menunggu diselesaikan",
          link: "/helpdesk/tik",
          isPrimary: true,
        },
        {
          id: "tiket-diproses-tik",
          title: "Tiket Diproses",
          value: summary.jumlah_tiket_diproses ?? 0,
          subtext: "Sedang dikerjakan petugas",
          link: "/helpdesk/tik?status=diproses",
        },
        {
          id: "request-desain-aktif-tik",
          title: "Request Desain Aktif",
          value: summary.jumlah_tugas_desain_aktif ?? 0,
          subtext:
            (summary.jumlah_tugas_desain_aktif ?? 0) === 0
              ? "Tidak ada request desain"
              : "Dalam antrean pengerjaan",
          link: "/design-graphic/assigned-tasks",
        },
        {
          id: "maintenance-mendatang-tik",
          title: "Jadwal Maintenance Mendatang",
          value: summary.jumlah_jadwal_maintenance_mendatang ?? 0,
          subtext: "Agenda rutin TIK",
          link: "/maintenance",
        },
      ];

    case "petugas-sarpras":
      return [
        {
          id: "tiket-ditugaskan-sarpras",
          title: "Tiket Ditugaskan",
          value: summary.jumlah_tiket_ditugaskan ?? 0,
          subtext: "Menunggu diselesaikan",
          link: "/helpdesk/sarpras",
          isPrimary: true,
        },
        {
          id: "tiket-diproses-sarpras",
          title: "Tiket Diproses",
          value: summary.jumlah_tiket_diproses ?? 0,
          subtext: "Sedang dikerjakan petugas",
          link: "/helpdesk/sarpras?status=diproses",
        },
        {
          id: "maintenance-mendatang-sarpras",
          title: "Jadwal Maintenance Mendatang",
          value: summary.jumlah_jadwal_maintenance_mendatang ?? 0,
          subtext: "Agenda rutin Sarpras",
          link: "/maintenance",
        },
      ];

    case "user":
    default:
      return [
        {
          id: "tiket-saya-aktif-user",
          title: "Tiket Saya Aktif",
          value: summary.jumlah_tiket_aktif ?? 0,
          subtext: "Menunggu diselesaikan",
          link: "/helpdesk",
          isPrimary: true,
        },
        {
          id: "tiket-menunggu-verifikasi-user",
          title: "Tiket Menunggu Verifikasi Saya",
          value: summary.jumlah_tiket_menunggu_verifikasi ?? 0,
          subtext: "Menunggu verifikasi",
          link: "/helpdesk?status=terselesaikan",
        },
        {
          id: "request-desain-persetujuan-user",
          title: "Request Desain Menunggu Persetujuan",
          value: summary.jumlah_request_menunggu_persetujuan ?? 0,
          subtext:
            (summary.jumlah_request_menunggu_persetujuan ?? 0) === 0
              ? "Tidak ada request desain"
              : "Menunggu persetujuan",
          link: "/design-graphic/my-requests?status=Menunggu%20Persetujuan",
        },
        {
          id: "notifikasi-belum-dibaca-user",
          title: "Notifikasi Belum Dibaca",
          value: unreadNotifCount,
          subtext:
            unreadNotifCount === 0 ? "Semua notifikasi telah dibaca" : "Notifikasi menunggu dibuka",
          link: "/notification",
          onAction: "open-notifications",
        },
      ];
  }
}

/**
 * Service integrasi data Dashboard dari endpoint resmi `GET /api/v1/dashboard`.
 * Semua role menggunakan 1 endpoint utama `/api/v1/dashboard` untuk `variant`,
 * `summary`, dan `charts`, ditambah `/api/v1/asset-maintenances` (kalender)
 * serta `/api/v1/notifications` (pengingat & jumlah belum dibaca).
 */
export const dashboardService = {
  /**
   * Mengembalikan struktur kosong (semua angka 0, array kosong) tanpa data mock palsu.
   */
  getEmptyDashboardByRole(role: string): SuperAdminDashboardData {
    const variant = normalizeDashboardVariant(role);
    return {
      stats: buildStatsByVariant(variant),
      ticketTrends: [],
      assetStatuses: [],
      maintenanceSchedules: [],
      reminders: [],
    };
  },

  /**
   * Mengambil data dashboard riil dari endpoint terpadu backend `GET /api/v1/dashboard`.
   */
  async getDashboardData(role: string): Promise<SuperAdminDashboardData> {
    const requestedVariant = normalizeDashboardVariant(role);
    const shouldFetchMaintenance = requestedVariant !== "user";

    try {
      const headers = getAuthHeaders();

      const dashboardPromise = apiFetch("/api/v1/dashboard", {
        headers,
        signal: AbortSignal.timeout(15000),
      });

      const maintenancePromise = shouldFetchMaintenance
        ? apiFetch("/api/v1/asset-maintenances?per_page=100", {
            headers,
            signal: AbortSignal.timeout(15000),
          })
        : Promise.resolve(null);

      const notificationsPromise = apiFetch("/api/v1/notifications?per_page=3", {
        headers,
        signal: AbortSignal.timeout(15000),
      });

      const [resDashboard, resMaintenances, resNotifications] = await Promise.allSettled([
        dashboardPromise,
        maintenancePromise,
        notificationsPromise,
      ]);

      // 1. Parse response utama GET /api/v1/dashboard
      let dashboardData: BackendDashboardApiResponse | null = null;
      if (resDashboard.status === "fulfilled" && resDashboard.value.ok) {
        const json = await resDashboard.value.json();
        dashboardData = (json?.data ?? json ?? null) as BackendDashboardApiResponse | null;
      }

      const activeVariant = dashboardData?.variant
        ? normalizeDashboardVariant(dashboardData.variant)
        : requestedVariant;

      // 2. Olah Jadwal Maintenance untuk Kalender (hanya data riil dari API, tidak fallback mock)
      let realSchedules: DashboardMaintenanceItem[] = [];
      if (
        resMaintenances.status === "fulfilled" &&
        resMaintenances.value !== null &&
        resMaintenances.value.ok
      ) {
        const j = await resMaintenances.value.json();
        const items = (
          Array.isArray(j?.data) ? j.data : Array.isArray(j) ? j : []
        ) as ApiMaintenanceRawItem[];

        realSchedules = items
          .filter((item) => Boolean(item.next_scheduled_date))
          .map((item: ApiMaintenanceRawItem, idx: number): DashboardMaintenanceItem => ({
            id: String(item.id ?? `sch-${idx}`),
            assetName:
              item.asset_code?.asset_item?.name ||
              item.asset_code?.item?.name ||
              item.assetCode?.assetItem?.name ||
              item.asset_name ||
              item.maintenance_type ||
              item.asset_code?.full_code ||
              "Aset Rumah Sakit",
            officerName:
              item.assigned_officer?.name || item.assignedOfficer?.name || "Belum ditugaskan",
            status: parseMaintenanceStatus(item.status),
            date: String(item.next_scheduled_date).slice(0, 10),
          }));
      }

      // 3. Olah Notifikasi untuk Widget Pengingat (sesuai kontrak NotificationApi)
      let realReminders: DashboardReminderItem[] = [];
      let unreadNotifCount = 0;
      if (resNotifications.status === "fulfilled" && resNotifications.value.ok) {
        const j = (await resNotifications.value.json()) as ApiNotificationsListResponse;
        const notifList = Array.isArray(j?.data)
          ? j.data
          : Array.isArray(j?.notifications)
            ? j.notifications
            : [];

        realReminders = notifList
          .slice(0, 3)
          .map((n: NotificationApi, idx: number): DashboardReminderItem => ({
            id: String(n.id || `notif-${idx}`),
            title: n.title || n.subtitle || "Aktivitas sistem",
            subtitle: n.subtitle && n.subtitle !== n.title ? n.subtitle : undefined,
            timeAgo: formatRelativeTime(n.created_at),
            isRead: Boolean(n.is_read),
            link: resolveNotificationUrl(n) ?? undefined,
          }));

        unreadNotifCount =
          typeof j?.unread_count === "number"
            ? j.unread_count
            : notifList.filter((n: NotificationApi) => !n.is_read).length;
      }

      const summary = dashboardData?.summary || {};
      const charts = dashboardData?.charts;

      // 4. Olah Tren Tiket 6 Bulan dari charts.tren_tiket_per_bulan
      let realTicketTrends: MonthlyTicketTrend[] = [];
      if (charts?.tren_tiket_per_bulan && typeof charts.tren_tiket_per_bulan === "object") {
        const entries = Object.entries(charts.tren_tiket_per_bulan);
        realTicketTrends = entries.map(([yearMonth, count]): MonthlyTicketTrend => {
          const [yStr, mStr] = yearMonth.split("-");
          const y = parseInt(yStr, 10) || new Date().getFullYear();
          const m = (parseInt(mStr, 10) || 1) - 1;
          return {
            month: MONTH_NAMES[m] || mStr,
            fullMonth: `${FULL_MONTH_NAMES[m] || mStr} ${y}`,
            year: y,
            count: typeof count === "number" ? count : 0,
          };
        });
      }

      // 5. Olah Komposisi Status Aset untuk Donut Chart
      let realAssetStatuses: AssetStatusItem[] = [];
      if (charts?.komposisi_status_aset && typeof charts.komposisi_status_aset === "object") {
        const k = charts.komposisi_status_aset;
        realAssetStatuses = [
          { key: "digunakan", label: "Digunakan", count: k["Digunakan"] ?? 0, color: "#1d4ed8" },
          {
            key: "tidak_digunakan",
            label: "Tidak Digunakan",
            count: k["Tidak Digunakan"] ?? 0,
            color: "#60a5fa",
          },
          { key: "rusak", label: "Rusak", count: k["Rusak"] ?? 0, color: "#ef4444" },
          { key: "dipinjam", label: "Dipinjam", count: k["Dipinjam"] ?? 0, color: "#f97316" },
        ];
      }

      // 6. Bangun Kartu Statistik langsung berdasarkan variant dan summary resmi backend
      const mappedStats = buildStatsByVariant(activeVariant, summary, unreadNotifCount);

      return {
        stats: mappedStats,
        ticketTrends: realTicketTrends,
        assetStatuses: realAssetStatuses,
        maintenanceSchedules: realSchedules,
        reminders: realReminders,
      };
    } catch {
      return this.getEmptyDashboardByRole(role);
    }
  },
};
