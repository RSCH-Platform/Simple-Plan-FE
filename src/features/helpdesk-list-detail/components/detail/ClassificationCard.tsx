import type { Ref } from "react";
import DetailCard from "./DetailCard";
import Dropdown, { type DropdownOption } from "../../../../components/ui/ui-template/Dropdown";
import Input from "../../../../components/ui/ui-template/Input";

type ClassificationDetail = {
  tik_detail?: {
    quality_category?: {
      id: number;
      name: string;
    } | null;
    it_tag?: {
      id: number;
      name: string;
    } | null;
    custom_it_tag_text?: string | null;
  } | null;

  sarpras_detail?: {
    sarpras_category?: {
      id: number;
      name: string;
    } | null;
  } | null;
};

type ClassificationCardProps = {
  isClassifying: boolean;
  isClassificationSaved: boolean;
  isSarpras: boolean;
  classificationRef: Ref<HTMLDivElement>;

  kategoriSarpras: string;
  setKategoriSarpras: (value: string) => void;
  kategoriSarprasOptions: DropdownOption[];
  kategoriSarprasError: string;
  setKategoriSarprasError: (value: string) => void;

  kategoriMutu: string;
  setKategoriMutu: (value: string) => void;
  kategoriMutuOptions: DropdownOption[];
  kategoriMutuError: string;
  setKategoriMutuError: (value: string) => void;

  tagsIT: string;
  setTagsIT: (value: string) => void;
  tagsITOptions: DropdownOption[];
  tagsITError: string;
  setTagsITError: (value: string) => void;

  customITTag: string;
  setCustomITTag: (value: string) => void;
  customITTagError: string;
  setCustomITTagError: (value: string) => void;

  classificationDetail?: ClassificationDetail | null;
};

export default function ClassificationCard({
  isClassifying,
  isClassificationSaved,
  isSarpras,
  classificationRef,

  kategoriSarpras,
  setKategoriSarpras,
  kategoriSarprasOptions,
  kategoriSarprasError,
  setKategoriSarprasError,

  kategoriMutu,
  setKategoriMutu,
  kategoriMutuOptions,
  kategoriMutuError,
  setKategoriMutuError,

  tagsIT,
  setTagsIT,
  tagsITOptions,
  tagsITError,
  setTagsITError,

  customITTag,
  setCustomITTag,
  customITTagError,
  setCustomITTagError,

  classificationDetail,
}: ClassificationCardProps) {
  const title = `Klasifikasi Tiket ${isSarpras ? "Sarpras" : "TIK"}`;

  // ==========================================
  // CEK TAGS IT LAIN-LAIN
  // ==========================================

  const selectedITTag = tagsITOptions.find((option) => String(option.value) === String(tagsIT));

  const isCustomITTag = selectedITTag?.label.trim().toLowerCase() === "lain-lain";

  // ==========================================
  // DATA KLASIFIKASI TERSIMPAN
  // ==========================================

  const kategoriSarprasLabel = classificationDetail?.sarpras_detail?.sarpras_category?.name ?? "-";

  const kategoriMutuLabel = classificationDetail?.tik_detail?.quality_category?.name ?? "-";

  const savedITTagName = classificationDetail?.tik_detail?.it_tag?.name ?? "";

  const savedCustomITTag = classificationDetail?.tik_detail?.custom_it_tag_text?.trim() ?? "";

  const tagsITLabel =
    savedITTagName.trim().toLowerCase() === "lain-lain"
      ? savedCustomITTag || savedITTagName
      : savedITTagName || "-";

  return (
    <>
      {/* ======================================
          MODE KLASIFIKASI
      ====================================== */}
      {isClassifying && (
        <div ref={classificationRef}>
          <DetailCard title={title} overflowVisible>
            <div className="space-y-4 px-4 py-5 sm:px-6">
              {isSarpras ? (
                /* KATEGORI SARPRAS */
                <div>
                  <label
                    className="
                      mb-2 block
                      text-sm font-semibold
                      text-slate-700
                      dark:text-slate-200
                    "
                  >
                    Kategori Sarpras
                    <span className="ml-0.5 text-red-500 dark:text-red-400">*</span>
                  </label>

                  <Dropdown
                    value={kategoriSarpras}
                    options={kategoriSarprasOptions}
                    onChange={(value) => {
                      setKategoriSarpras(value);

                      if (value) {
                        setKategoriSarprasError("");
                      }
                    }}
                    searchable
                    placeholder="Pilih kategori sarpras"
                    className="w-full"
                    error={kategoriSarprasError}
                  />
                </div>
              ) : (
                <>
                  {/* KATEGORI MUTU */}
                  <div>
                    <label
                      className="
                        mb-2 block
                        text-sm font-semibold
                        text-slate-700
                        dark:text-slate-200
                      "
                    >
                      Kategori Mutu
                      <span className="ml-0.5 text-red-500 dark:text-red-400">*</span>
                    </label>

                    <Dropdown
                      value={kategoriMutu}
                      options={kategoriMutuOptions}
                      onChange={(value) => {
                        setKategoriMutu(value);

                        if (value) {
                          setKategoriMutuError("");
                        }
                      }}
                      searchable

                      placeholder="Pilih kategori mutu"
                      className="w-full"
                      error={kategoriMutuError}
                    />
                  </div>

                  {/* TAGS IT */}
                  <div>
                    <label
                      className="
                        mb-2 block
                        text-sm font-semibold
                        text-slate-700
                        dark:text-slate-200
                      "
                    >
                      Tags IT
                      <span className="ml-0.5 text-red-500 dark:text-red-400">*</span>
                    </label>

                    <Dropdown
                      value={tagsIT}
                      options={tagsITOptions}
                      onChange={(value) => {
                        setTagsIT(value);

                        if (value) {
                          setTagsITError("");
                        }

                        const selectedOption = tagsITOptions.find(
                          (option) => String(option.value) === String(value),
                        );

                        const selectedIsCustom =
                          selectedOption?.label.trim().toLowerCase() === "lain-lain";

                        // Bersihkan input custom ketika
                        // berpindah ke tag biasa.
                        if (!selectedIsCustom) {
                          setCustomITTag("");
                          setCustomITTagError("");
                        }
                      }}
                      searchable
                      placeholder="Pilih tags IT"
                      className="w-full"
                      error={tagsITError}
                    />

                    {/* TAGS IT LAIN-LAIN */}
                    {isCustomITTag && (
                      <div className="mt-4">
                        <Input
                          label="Tags IT lainnya"
                          value={customITTag}
                          onChange={(event) => {
                            setCustomITTag(event.target.value);

                            if (event.target.value.trim()) {
                              setCustomITTagError("");
                            }
                          }}
                          placeholder="Masukkan tags IT"
                          error={customITTagError}
                          required
                        />
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </DetailCard>
        </div>
      )}

      {/* ======================================
          HASIL KLASIFIKASI TERSIMPAN
      ====================================== */}
      {isClassificationSaved && (
        <DetailCard title={title}>
          <div className="px-4 py-5 sm:px-6">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              {isSarpras ? (
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Kategori Sarpras</p>

                  <p className="mt-1.5 text-sm font-semibold text-text-title">
                    {kategoriSarprasLabel}
                  </p>
                </div>
              ) : (
                <>
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Kategori Mutu</p>

                    <p className="mt-1.5 text-sm font-semibold text-text-title">
                      {kategoriMutuLabel}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Tags IT</p>

                    <p className="mt-1.5 wrap-break-word text-sm font-semibold text-text-title">
                      {tagsITLabel}
                    </p>
                  </div>
                </>
              )}
            </div>
          </div>
        </DetailCard>
      )}
    </>
  );
}
