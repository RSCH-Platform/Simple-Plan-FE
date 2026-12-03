import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { DashboardMaintenanceItem } from "../../types/dashboard.types";

interface MaintenanceCalendarWidgetProps {
  schedules: DashboardMaintenanceItem[];
}

const MONTH_NAMES_ID = [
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

function getStatusBadgeClass(status: DashboardMaintenanceItem["status"]): string {
  switch (status) {
    case "Selesai":
      return "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300";
    case "Terlambat":
      return "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300";
    case "Terjadwal":
    default:
      return "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800/60 dark:bg-blue-950/40 dark:text-blue-300";
  }
}

export default function MaintenanceCalendarWidget({ schedules }: MaintenanceCalendarWidgetProps) {
  const navigate = useNavigate();
  const today = new Date();
  const todayYear = today.getFullYear();
  const todayMonth = today.getMonth();
  const todayDate = today.getDate();

  const [viewYear, setViewYear] = useState<number>(todayYear);
  const [viewMonth, setViewMonth] = useState<number>(todayMonth);
  const [selectedDay, setSelectedDay] = useState<number>(todayDate);

  const viewMonthNum = viewMonth + 1;
  const viewMonthStr = String(viewMonthNum).padStart(2, "0");
  const monthLabel = MONTH_NAMES_ID[viewMonth];
  const monthName = `${monthLabel} ${viewYear}`;
  const daysInMonth = new Date(viewYear, viewMonthNum, 0).getDate();
  const firstDayOffset = (new Date(viewYear, viewMonth, 1).getDay() + 6) % 7;

  const dayNames = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

  const safeSelectedDay = Math.min(selectedDay, daysInMonth);
  const formattedSelectedDay = `${viewYear}-${viewMonthStr}-${String(safeSelectedDay).padStart(2, "0")}`;
  const daySchedules = schedules.filter((s) => s.date.startsWith(formattedSelectedDay));

  const daysWithSchedule = new Set(
    schedules
      .filter((s) => s.date.startsWith(`${viewYear}-${viewMonthStr}`))
      .map((s) => {
        const parts = s.date.split("-");
        return parseInt(parts[2], 10);
      })
      .filter((n) => !Number.isNaN(n)),
  );

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
    setSelectedDay(1);
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
    setSelectedDay(1);
  };

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-gray-100 bg-white p-5 md:p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-bold text-gray-800 dark:text-slate-100">
          Jadwal Maintenance
        </h2>
        <button
          type="button"
          onClick={() => navigate("/maintenance")}
          className="text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 transition-colors cursor-pointer"
        >
          Lihat semua
        </button>
      </div>

      <div className="mt-4 grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        <div className="md:col-span-6 lg:col-span-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-gray-800 dark:text-slate-200">{monthName}</span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handlePrevMonth}
                aria-label="Bulan sebelumnya"
                className="flex h-6 w-6 items-center justify-center rounded-md text-gray-500 hover:bg-gray-100 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={handleNextMonth}
                aria-label="Bulan berikutnya"
                className="flex h-6 w-6 items-center justify-center rounded-md text-gray-500 hover:bg-gray-100 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold text-gray-400 dark:text-slate-500 mb-1">
            {dayNames.map((day) => (
              <div key={day} className="py-0.5">
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1 text-center">
            {Array.from({ length: firstDayOffset }).map((_, i) => (
              <div key={`empty-${i}`} className="h-8 w-8 mx-auto" />
            ))}

            {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1;
              const isSelected = day === safeSelectedDay;
              const isToday =
                viewYear === todayYear && viewMonth === todayMonth && day === todayDate;
              const hasDot = daysWithSchedule.has(day);
              const dayScheduleCount = schedules.filter((s) =>
                s.date.startsWith(`${viewYear}-${viewMonthStr}-${String(day).padStart(2, "0")}`),
              ).length;

              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => setSelectedDay(day)}
                  title={
                    hasDot
                      ? `${dayScheduleCount} jadwal maintenance`
                      : `Tanggal ${day} ${monthName}`
                  }
                  className="group relative flex h-8 w-8 mx-auto flex-col items-center justify-center rounded-lg text-xs transition-colors cursor-pointer"
                >
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] transition-all duration-150 ${
                      isSelected
                        ? "bg-[#003178] font-bold text-white shadow-xs scale-105"
                        : isToday
                          ? "bg-blue-50 font-bold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300"
                          : "text-gray-700 group-hover:bg-gray-100 font-medium dark:text-slate-300 dark:group-hover:bg-slate-800"
                    }`}
                  >
                    {day}
                  </span>

                  <div className="h-1.5 flex items-center justify-center">
                    {hasDot ? (
                      <span className="h-1 w-1 rounded-full bg-amber-500" />
                    ) : (
                      <span className="h-1 w-1 rounded-full bg-transparent" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="md:col-span-6 lg:col-span-7 flex flex-col justify-start">
          <div className="flex items-center justify-between mb-3 border-b border-gray-100 dark:border-slate-800 pb-2">
            <span className="text-xs font-bold text-gray-800 dark:text-slate-200">
              {safeSelectedDay} {monthLabel} {viewYear}
            </span>
            <span className="text-[11px] text-gray-400 dark:text-slate-500">
              {daySchedules.length} jadwal
            </span>
          </div>

          {daySchedules.length === 0 ? (
            <div className="flex min-h-[140px] flex-col items-center justify-center rounded-xl bg-gray-50/70 p-4 text-center dark:bg-slate-800/40">
              <p className="text-xs text-gray-500 dark:text-slate-400">
                Tidak ada jadwal pada tanggal ini.
              </p>
              <p className="mt-1 text-[11px] text-gray-400 dark:text-slate-500">
                Pilih tanggal yang memiliki titik oranye untuk melihat jadwal.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[240px] overflow-y-auto pr-1">
              {daySchedules.map((item) => (
                <div
                  key={item.id}
                  onClick={() => navigate(`/maintenance/${item.id}`)}
                  className="flex items-center justify-between rounded-xl border border-gray-100 bg-gray-50/50 p-3.5 transition hover:border-blue-200 dark:border-slate-800 dark:bg-slate-800/50 dark:hover:border-slate-700 cursor-pointer"
                >
                  <div className="min-w-0 pr-3">
                    <p className="text-xs font-semibold text-gray-800 dark:text-slate-100 truncate">
                      {item.assetName}
                    </p>
                    <p className="mt-0.5 text-[11px] text-gray-400 dark:text-slate-400">
                      {item.officerName}
                    </p>
                  </div>

                  <span
                    className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${getStatusBadgeClass(item.status)}`}
                  >
                    {item.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
