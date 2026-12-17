import { useEffect, useState } from "react";

import { useAuth } from "@/features/auth-login/context/AuthContext";
import { getAssetClassifications } from "@/features/inventaris/services/inventarisApi";
import { getAssetLocations } from "@/features/helpdesk-create/services/searchApi";

import DownloadReport from "./DownloadOptions";

import { IconAlertCircle } from "@tabler/icons-react";

import Button from "@/components/ui/ui-template/Button";
import DateInput from "@/components/ui/ui-template/DateInput";
import Dropdown from "@/components/ui/ui-template/Dropdown";

import { serviceOptions } from "../services/report.service";

import type { ReportFilters as Filters } from "../types/report.types";

// =====================================
// PROPS
// =====================================

interface Props {
  value: Filters;
  onChange: (next: Filters) => void;
  onApply: () => void;
  onDownload: (format: "pdf" | "excel") => void;
  hasData: boolean;
  error?: string;
}

// =====================================
// DROPDOWN OPTIONS
// =====================================

const statusOptions = [
  { label: "Semua", value: "all" },
  ...["Digunakan", "Tidak Digunakan", "Dipinjam", "Rusak"].map((value) => ({
    label: value,
    value,
  })),
];

// =====================================
// STYLING
// =====================================

const fieldLabel = `
  mb-1.5 block
  text-xs font-normal
  leading-4 text-slate-600
  dark:text-slate-300
  lg:font-medium
`;

const fieldWrapper = `
  min-w-0 w-full
  [&>div]:w-full
`;

// =====================================
// MAIN COMPONENT
// =====================================

export default function ReportFilters({
  value,
  onChange,
  onApply,
  onDownload,
  hasData,
  error,
}: Props) {
  // =====================================
  // ROLE ACCESS
  // =====================================

  const { user } = useAuth();

  const isSarprasCoordinator = user?.role === "koordinator-sarpras";

  // =====================================
  // LOOKUP STATES
  // =====================================

  const [classificationOptions, setClassificationOptions] = useState([
    { label: "Semua", value: "all" },
  ]);

  const [locationOptions, setLocationOptions] = useState([{ label: "Semua", value: "all" }]);

  const [lookupError, setLookupError] = useState("");

  // =====================================
  // ACTIVE MODULE
  // =====================================

  const isInventory = value.module === "inventaris";

  const isMaintenance = value.module === "maintenance";

  const isHelpdesk = value.module === "helpdesk";

  const isDesign = value.module === "desain-grafis";

  // =====================================
  // FETCH DROPDOWN OPTIONS
  // =====================================

  useEffect(() => {
    if (value.module !== "inventaris" && value.module !== "maintenance") {
      return;
    }

    let active = true;

    getAssetClassifications()
      .then((items) => {
        if (active) {
          setClassificationOptions([
            {
              label: "Semua",
              value: "all",
            },
            ...items.map((item) => ({
              label: item.name,
              value: String(item.id),
            })),
          ]);
        }
      })
      .catch(() => {
        if (active) {
          setLookupError("Gagal memuat klasifikasi.");
        }
      });

    if (value.module === "inventaris") {
      getAssetLocations()
        .then((items) => {
          if (active) {
            setLocationOptions([
              {
                label: "Semua",
                value: "all",
              },
              ...items.map((item) => ({
                label: item.name,
                value: String(item.id),
              })),
            ]);
          }
        })
        .catch(() => {
          if (active) {
            setLookupError("Gagal memuat lokasi.");
          }
        });
    }

    return () => {
      active = false;
    };
  }, [value.module]);

  // =====================================
  // ROLE-BASED CLASSIFICATION OPTIONS
  // =====================================

  const availableClassificationOptions = classificationOptions.filter((option) => {
    if (isSarprasCoordinator) {
      return option.label.trim().toLowerCase() !== "alat it";
    }

    return true;
  });

  const availableServiceOptions = isSarprasCoordinator
    ? serviceOptions.filter((option) => option.value === "sarpras")
    : serviceOptions;

  // =====================================
  // DEFAULT DROPDOWN VALUES
  // =====================================

  const selectedService = isSarprasCoordinator ? "sarpras" : value.service || "all";

  const selectedClassification = value.classification || "all";

  const selectedStatus = value.status || "all";

  const selectedLocation = value.location || "all";

  // =====================================
  // VALIDATION
  // =====================================

  const isInvalidPeriod = Boolean(
    !isInventory && value.startDate && value.endDate && value.startDate > value.endDate,
  );

  const isRestrictedClassification =
    isSarprasCoordinator &&
    (isInventory || isMaintenance) &&
    classificationOptions.some(
      (option) =>
        option.value === selectedClassification && option.label.trim().toLowerCase() === "alat tik",
    );

  const periodError = isInvalidPeriod
    ? "Periode akhir tidak boleh lebih awal dari periode awal."
    : "";

  const classificationError = isRestrictedClassification
    ? "Klasifikasi Alat TIK tidak tersedia untuk role ini."
    : "";

  const displayError =
    periodError ||
    classificationError ||
    error ||
    (isInventory || isMaintenance ? lookupError : "");

  // =====================================
  // UPDATE FILTER
  // =====================================

  const update = (patch: Partial<Filters>) => {
    onChange({
      ...value,
      ...patch,
    });
  };

  // =====================================
  // RENDER
  // =====================================

  return (
    <section
      className="
        min-w-0 rounded-xl
        bg-white px-4 py-4
        shadow-sm

        dark:bg-slate-900

        sm:p-5
        lg:p-4
      "
    >
      {/* ========================== */}
      {/* FILTER GRID */}
      {/* ========================== */}

      <div
        className={`
          grid min-w-0
          grid-cols-1 gap-3

          md:grid-cols-2
          md:gap-4

          lg:items-end

          ${
            isDesign
              ? "lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]"
              : "lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto]"
          }
        `}
      >
        {/* ========================== */}
        {/* INVENTARIS FILTER */}
        {/* ========================== */}

        {isInventory ? (
          <>
            {/* KLASIFIKASI */}

            <div className={fieldWrapper}>
              <label className={fieldLabel}>Klasifikasi</label>

              <Dropdown
                className="w-full!"
                value={isRestrictedClassification ? "" : selectedClassification}
                options={availableClassificationOptions}
                placeholder={isRestrictedClassification ? "Pilih Klasifikasi" : "Semua"}
                onChange={(classification) =>
                  update({
                    classification,
                  })
                }
                mobileSheet
                sheetTitle="Pilih Klasifikasi"
              />
            </div>

            {/* STATUS */}

            <div className={fieldWrapper}>
              <label className={fieldLabel}>Status</label>

              <Dropdown
                className="w-full!"
                value={selectedStatus}
                options={statusOptions}
                placeholder="Semua"
                onChange={(status) =>
                  update({
                    status,
                  })
                }
                mobileSheet
                sheetTitle="Pilih Status"
              />
            </div>

            {/* LOKASI RUANGAN */}

            <div className={fieldWrapper}>
              <label className={fieldLabel}>Lokasi Ruangan</label>

              <Dropdown
                className="w-full!"
                value={selectedLocation}
                options={locationOptions}
                placeholder="Semua"
                onChange={(location) =>
                  update({
                    location,
                  })
                }
                mobileSheet
                sheetTitle="Pilih Lokasi Ruangan"
              />
            </div>
          </>
        ) : (
          <>
            {/* ========================== */}
            {/* PERIODE AWAL */}
            {/* ========================== */}

            <div className={fieldWrapper}>
              <label className={fieldLabel}>Periode Awal</label>

              <DateInput
                variant="month"
                value={value.startDate}
                onChange={(startDate) =>
                  update({
                    startDate,
                  })
                }
              />
            </div>

            {/* ========================== */}
            {/* PERIODE AKHIR */}
            {/* ========================== */}

            <div className={fieldWrapper}>
              <label className={fieldLabel}>Periode Akhir</label>

              <DateInput
                variant="month"
                value={value.endDate}
                invalid={isInvalidPeriod}
                onChange={(endDate) =>
                  update({
                    endDate,
                  })
                }
              />
            </div>

            {/* ========================== */}
            {/* JENIS LAYANAN / KLASIFIKASI */}
            {/* ========================== */}

            {(isHelpdesk || isMaintenance) && (
              <div className={fieldWrapper}>
                <label className={fieldLabel}>{isHelpdesk ? "Jenis Layanan" : "Klasifikasi"}</label>

                <Dropdown
                  className="w-full!"
                  value={
                    isHelpdesk
                      ? selectedService
                      : isRestrictedClassification
                        ? ""
                        : selectedClassification
                  }
                  options={isHelpdesk ? availableServiceOptions : availableClassificationOptions}
                  placeholder={isRestrictedClassification ? "Pilih Klasifikasi" : "Semua"}
                  onChange={(next) => {
                    if (isHelpdesk) {
                      update({
                        service: isSarprasCoordinator ? "sarpras" : next,
                      });
                    } else {
                      update({
                        classification: next,
                      });
                    }
                  }}
                  mobileSheet
                  sheetTitle={isHelpdesk ? "Pilih Jenis Layanan" : "Pilih Klasifikasi"}
                />
              </div>
            )}
          </>
        )}

        {/* ========================== */}
        {/* ACTION BUTTONS */}
        {/* ========================== */}

        <div
          className="
            mt-1 grid min-w-0
            grid-cols-2 items-stretch
            gap-3

            md:mt-0

            lg:flex lg:items-center
            lg:gap-2
          "
        >
          {/* TAMPILKAN */}

          <div
            className="
              min-w-0
              [&>button]:w-full
            "
          >
            <Button
              className="
                w-full min-w-0
                justify-center
                lg:min-w-28
              "
              size="sm"
              label="Tampilkan"
              disabled={isInvalidPeriod || isRestrictedClassification}
              onClick={onApply}
            />
          </div>

          {/* UNDUH */}

          <div
            className="
              min-w-0
              [&>div]:w-full
              [&>button]:w-full
              [&>div>button]:w-full
            "
          >
            <DownloadReport
              hasData={hasData && !isRestrictedClassification}
              onDownload={onDownload}
            />
          </div>
        </div>
      </div>

      {/* ========================== */}
      {/* ERROR MESSAGE */}
      {/* ========================== */}

      {displayError && (
        <div className="pt-3">
          <div
            role="alert"
            className="
              flex items-start gap-1.5
              text-xs leading-4
              text-danger-500
            "
          >
            <IconAlertCircle size={14} strokeWidth={2} className="shrink-0" />

            <span>{displayError}</span>
          </div>
        </div>
      )}
    </section>
  );
}
