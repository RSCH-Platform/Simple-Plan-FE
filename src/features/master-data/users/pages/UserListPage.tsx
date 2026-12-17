import { useState, useEffect } from "react";
import { Search, Plus, Folder, SlidersHorizontal, Info } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { getUsers, getUnits, type GetUsersParams } from "../services/userApi";
import type { ApiUser } from "../types/user";
import UserFormModal from "../components/UserFormModal";
import UserSuccessModal from "../components/UserSuccessModal";
import UserCardMobile from "../components/UserCardMobile";
import UserFilterBottomSheet from "../components/UserFilterBottomSheet";
import Table from "@/components/ui/ui-template/Table";
import type { ApiMeta } from "@/types/api";

export default function UserListPage() {
  const navigate = useNavigate();

  const [users, setUsers] = useState<ApiUser[]>([]);
  const [units, setUnits] = useState<{ id: number; name: string }[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState("");
  const [unitFilter, setUnitFilter] = useState<number | "">("");
  const [statusFilter, setStatusFilter] = useState("");

  const [currentPage, setCurrentPage] = useState(1);
  const [meta, setMeta] = useState<ApiMeta | null>(null);

  const [showAddModal, setShowAddModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showFilterSheet, setShowFilterSheet] = useState(false);

  const fetchUserList = async () => {
    setIsLoading(true);

    try {
      const params: GetUsersParams = {
        page: currentPage,
      };

      if (searchQuery) params["filter[search]"] = searchQuery;
      if (unitFilter) params["filter[unit_id]"] = unitFilter;

      const result = await getUsers(params);

      if (result.data) {
        const responseData = result as unknown as {
          data: {
            data: ApiUser[];
            meta: ApiMeta;
          };
        };

        const dataArr = Array.isArray(result.data) ? result.data : responseData.data.data;

        const metaObj = Array.isArray(result.data) ? result.meta : responseData.data.meta;

        let filtered = dataArr || [];

        if (statusFilter) {
          filtered = filtered.filter((u: ApiUser) => u.status_user === statusFilter);
        }

        setUsers(filtered);

        if (metaObj) {
          setMeta(metaObj as unknown as ApiMeta);
        }
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchUserList();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, searchQuery, unitFilter, statusFilter]);

  useEffect(() => {
    const fetchDropdowns = async () => {
      try {
        const unitsData = await getUnits();
        setUnits(unitsData);
      } catch (error) {
        console.error("Gagal memuat filter units", error);
      }
    };

    fetchDropdowns();
  }, []);

  return (
    <div className="flex h-full w-full min-w-0 max-w-full flex-col bg-background text-text">
      <div className="flex w-full min-w-0 max-w-full flex-1 flex-col px-4 py-4 md:px-6 md:py-6 xl:px-8">
        {/* === HEADER DESKTOP === */}
        <div className="mb-6 hidden min-w-0 items-center justify-between gap-4 md:flex">
          <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100">
            Daftar Pengguna Sistem
          </h1>

          <button
            onClick={() => setShowAddModal(true)}
            className="flex shrink-0 cursor-pointer items-center gap-2 rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-[#00255c]"
          >
            <Plus className="h-4 w-4" />
            Tambah Pengguna
          </button>
        </div>

        {/* === CONTROLS MOBILE === */}
        <div className="mb-4 flex min-w-0 items-center gap-2 md:hidden">
          <div className="relative min-w-0 flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />

            <input
              type="text"
              placeholder="Cari nama ....."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-4 text-sm text-slate-800 outline-none placeholder-slate-400 focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            />
          </div>

          <button
            onClick={() => setShowFilterSheet(true)}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
          >
            <SlidersHorizontal className="h-4 w-4" />
          </button>

          <button
            onClick={() => setShowAddModal(true)}
            className="flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-primary-600 px-3 text-sm font-medium text-white transition hover:bg-[#00255c]"
          >
            <Plus className="h-4 w-4" />
            Tambah
          </button>
        </div>

        {/* === LIST MOBILE === */}
        <div className="min-w-0 flex-1 space-y-3 md:hidden">
          {isLoading ? (
            <div className="py-10 text-center text-sm text-text-secondary">
              Memuat data pengguna...
            </div>
          ) : users.length > 0 ? (
            <>
              {users.map((user) => (
                <UserCardMobile
                  key={user.id}
                  user={user}
                  onClick={() => navigate(`/master-data/users/${user.id}`)}
                />
              ))}

              {/* === PAGINATION MOBILE === */}
              {meta && meta.last_page > 1 && (
                <div className="flex items-center justify-center gap-4 py-4">
                  <button
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={meta.current_page <= 1}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1 text-sm text-slate-700 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    Prev
                  </button>

                  <span className="text-xs text-text-secondary">
                    {meta.current_page} / {meta.last_page}
                  </span>

                  <button
                    onClick={() => setCurrentPage((p) => Math.min(meta.last_page, p + 1))}
                    disabled={meta.current_page >= meta.last_page}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1 text-sm text-slate-700 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="flex h-[50vh] flex-col items-center justify-center text-center">
              <div className="flex items-center gap-2 text-slate-400">
                <Info className="h-5 w-5" />
                <span className="text-[15px]">User tidak ditemukan!</span>
              </div>
            </div>
          )}
        </div>

        {/* === VIEW DESKTOP === */}
        <div className="hidden w-full min-w-0 max-w-full overflow-hidden rounded-xl border border-slate-200 bg-table-card dark:border-slate-700 md:block">
          {/* === FILTER DAN SEARCH === */}
          <div className="flex min-w-0 flex-col gap-4 border-b border-slate-200 bg-table-card p-4 dark:border-slate-700 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex min-w-0 flex-wrap items-center gap-3">
              <select
                value={unitFilter}
                onChange={(e) => {
                  setUnitFilter(e.target.value ? Number(e.target.value) : "");
                  setCurrentPage(1);
                }}
                className="w-full min-w-0 max-w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 sm:w-auto 
                "
              >
                <option value="">Semua Unit</option>

                {units.map((unit) => (
                  <option key={unit.id} value={unit.id}>
                    {unit.name}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full min-w-0 max-w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 sm:w-auto"
              >
                <option value="">Semua Status</option>
                <option value="Aktif">Aktif</option>
                <option value="Nonaktif">Nonaktif</option>
              </select>
            </div>

            <div className="relative w-full min-w-0 xl:max-w-sm">
              <input
                type="text"
                placeholder="Cari data..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-3 pr-10 text-sm text-slate-700 outline-none placeholder-slate-400 focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              />

              <Search className="pointer-events-none absolute right-3 top-2.5 h-4 w-4 text-slate-400" />
            </div>
          </div>

          {/* === TABLE DESKTOP === */}
          <Table
            className="w-full min-w-145 table-fixed"
            wrapperClassName="w-full min-w-0 max-w-full overflow-x-auto"
          >
            <colgroup>
              <col className="w-[35%]" />
              <col className="w-[25%]" />
              <col className="w-[25%]" />
              <col className="w-[15%]" />
            </colgroup>

            <Table.Thead>
              <tr>
                <Table.Th className="px-3 lg:px-4 xl:px-6">NAMA</Table.Th>

                <Table.Th className="px-3 lg:px-4 xl:px-6">UNIT</Table.Th>

                <Table.Th className="px-3 lg:px-4 xl:px-6">JABATAN</Table.Th>

                <Table.Th className="px-3 lg:px-4 xl:px-6">STATUS</Table.Th>
              </tr>
            </Table.Thead>

            <Table.Tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={4} className="py-10 text-center text-sm text-text-secondary">
                    Memuat data pengguna...
                  </td>
                </tr>
              ) : users.length > 0 ? (
                users.map((user) => {
                  const initials = user.nama.substring(0, 2).toUpperCase();

                  const isAktif = user.status_user === "Aktif";

                  return (
                    <tr
                      key={user.id}
                      className="group cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-slate-700/60"
                      onClick={() => navigate(`/master-data/users/${user.id}`)}
                    >
                      {/* NAMA */}
                      <Table.Td className="whitespace-normal wrap-break-word px-3 lg:px-4 xl:px-6">
                        <div className="flex min-w-0 items-center gap-2 lg:gap-3">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-900 dark:bg-blue-900/40 dark:text-blue-300">
                            {initials}
                          </div>

                          <span className="min-w-0 whitespace-normal wrap-break-word font-medium text-slate-900 transition-colors group-hover:text-blue-600 dark:text-slate-100 dark:group-hover:text-blue-400">
                            {user.nama}
                          </span>
                        </div>
                      </Table.Td>

                      {/* UNIT */}
                      <Table.Td className="whitespace-normal wrap-break-word px-3 lg:px-4 xl:px-6">
                        {user.unit_user}
                      </Table.Td>

                      {/* JABATAN */}
                      <Table.Td className="whitespace-normal wrap-break-word px-3 lg:px-4 xl:px-6">
                        {user.jabatan}
                      </Table.Td>

                      {/* STATUS */}
                      <Table.Td className="whitespace-nowrap px-3 lg:px-4">
                        <div
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${
                            isAktif
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                              : "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300"
                          }`}
                        >
                          {isAktif ? "Aktif" : "Nonaktif"}
                        </div>
                      </Table.Td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={4} className="py-20 text-center">
                    <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-slate-100 bg-slate-50 dark:border-slate-700 dark:bg-slate-800">
                      <Folder className="h-6 w-6 text-slate-400" />
                    </div>

                    <h3 className="mb-1 font-semibold text-slate-900 dark:text-slate-100">
                      User tidak ditemukan
                    </h3>

                    <p className="text-xs text-text-secondary">
                      {searchQuery
                        ? `Pencarian untuk "${searchQuery}" tidak membuahkan hasil.`
                        : "Belum ada data pengguna."}
                    </p>
                  </td>
                </tr>
              )}
            </Table.Tbody>
          </Table>

          {/* === PAGINATION DESKTOP === */}
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-table-card px-4 py-4 dark:border-slate-700 lg:px-6">
            <p className="text-xs text-text-secondary">
              Menampilkan {meta?.from || 0}-{meta?.to || 0} dari{" "}
              <span className="font-semibold">{meta?.total || 0}</span> pengguna
            </p>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={!meta || meta.current_page <= 1}
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded text-slate-400 transition hover:bg-slate-100 disabled:opacity-40 disabled:hover:bg-transparent dark:hover:bg-slate-700"
              >
                &lt;
              </button>

              {meta &&
                (function () {
                  const start = Math.max(1, meta.current_page - 2);
                  const end = Math.min(meta.last_page, start + 4);

                  const adjustedStart = Math.max(1, Math.min(start, end - 4));

                  const pages = Array.from(
                    {
                      length: Math.max(1, end - adjustedStart + 1),
                    },
                    (_, i) => adjustedStart + i,
                  );

                  return pages.map((page) => (
                    <button
                      key={page}
                      type="button"
                      onClick={() => setCurrentPage(page)}
                      className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded text-xs font-medium transition ${
                        currentPage === page
                          ? "bg-blue-900 text-white"
                          : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700"
                      }`}
                    >
                      {page}
                    </button>
                  ));
                })()}

              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.min(meta?.last_page || 1, p + 1))}
                disabled={!meta || meta.current_page >= meta.last_page}
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded text-slate-400 transition hover:bg-slate-100 disabled:opacity-40 disabled:hover:bg-transparent dark:hover:bg-slate-700"
              >
                &gt;
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* === FILTER BOTTOM SHEET === */}
      <UserFilterBottomSheet
        isOpen={showFilterSheet}
        onClose={() => setShowFilterSheet(false)}
        units={units}
        currentUnitFilter={unitFilter}
        currentStatusFilter={statusFilter}
        onApply={(unitId, status) => {
          setUnitFilter(unitId);
          setStatusFilter(status);
          setCurrentPage(1);
        }}
      />

      {/* === ADD USER MODAL === */}
      {showAddModal && (
        <UserFormModal
          isOpen={showAddModal}
          onClose={() => setShowAddModal(false)}
          onSuccess={() => {
            setShowAddModal(false);
            setShowSuccessModal(true);
            fetchUserList();
          }}
        />
      )}

      {/* === SUCCESS MODAL === */}
      {showSuccessModal && (
        <UserSuccessModal
          isOpen={showSuccessModal}
          onClose={() => setShowSuccessModal(false)}
          title="Berhasil Ditambahkan!"
          message="Data user berhasil ditambahkan"
        />
      )}
    </div>
  );
}
