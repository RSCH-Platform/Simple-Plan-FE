# Continuous Integration & Continuous Delivery

Dokumentasi pipeline frontend Simple Plan — Rumah Sakit Citra Husada.

## Tujuan dan ruang lingkup

Pipeline frontend menggunakan GitHub Actions untuk melakukan validasi perubahan kode. Dokumen ini dipisahkan menjadi dua bagian: Continuous Integration (CI) untuk validasi kode dan Continuous Delivery (CD) untuk mekanisme penyediaan paket aplikasi apabila diterapkan. Deployment ke server production mengikuti prosedur infrastruktur yang berlaku dan tidak termasuk cakupan panduan CI ini.

## Bagian A — Continuous Integration (CI)

Continuous Integration bertujuan memastikan perubahan kode dapat diintegrasikan melalui pemeriksaan dependency, ESLint, TypeScript, dan production build secara otomatis.

### A.1 Konfigurasi workflow CI

File: `.github/workflows/ci.yml`.

| Parameter        | Konfigurasi                  |
| ---------------- | ---------------------------- |
| Nama workflow    | `CI`                         |
| Job              | `Frontend Validation` (`ci`) |
| Runner           | `ubuntu-latest`              |
| Timeout          | 15 menit                     |
| Permission       | `contents: read`             |
| Node.js          | `22.22.0`                    |
| Dependency cache | npm                          |
| Checkout         | `actions/checkout@v7`        |
| Setup Node.js    | `actions/setup-node@v7`      |

Konfigurasi di atas mengacu pada workflow CI yang telah diperiksa. Gunakan file workflow pada branch yang bersangkutan sebagai sumber konfigurasi aktual.

### A.2 Trigger workflow

| Event               | Branch / kondisi                                                                  |
| ------------------- | --------------------------------------------------------------------------------- |
| `push`              | `main`, `develop`, `feature/**`, `fix/**`, `refactor/**`, `ci/**`                 |
| `pull_request`      | Target `main` atau `develop`                                                      |
| `workflow_dispatch` | Eksekusi manual apabila workflow tersedia untuk dijalankan melalui GitHub Actions |

Push ke `docs/**` tidak termasuk trigger push CI tersebut. Pull Request dari branch dokumentasi menuju `develop` atau `main` tetap memicu CI.

### A.3 Tahapan Continuous Integration

```mermaid
flowchart TD
    A[Push / Pull Request / Manual] --> B[Checkout repository]
    B --> C[Setup Node.js dan npm cache]
    C --> D[npm ci]
    D --> E[npm run lint]
    E --> F[npm run build]
    F --> G[CI berhasil]
    D -. Gagal .-> H[Periksa log dan perbaiki]
    E -. Gagal .-> H
    F -. Gagal .-> H
```

| Tahap    | Perintah / action       | Fungsi                                                 |
| -------- | ----------------------- | ------------------------------------------------------ |
| Checkout | `actions/checkout@v7`   | Mengambil source code sesuai event workflow.           |
| Setup    | `actions/setup-node@v7` | Menyiapkan Node.js dan cache npm.                      |
| Install  | `npm ci`                | Menginstal dependency berdasarkan `package-lock.json`. |
| Lint     | `npm run lint`          | Menjalankan `eslint .`.                                |
| Build    | `npm run build`         | Menjalankan `tsc -b && vite build`.                    |

Validasi TypeScript merupakan bagian dari script build. Jika sebuah tahap gagal, job gagal dan tahap normal berikutnya tidak dijalankan. Workflow yang diperiksa belum menjalankan unit test atau pemeriksaan Prettier secara terpisah; keberhasilan CI tidak berarti seluruh pengujian fungsional telah dilakukan.

### A.4 Environment pipeline

Konfigurasi yang terlihat pada job CI:

| Variable           | Nilai                   | Fungsi                                    |
| ------------------ | ----------------------- | ----------------------------------------- |
| `HUSKY`            | `0`                     | Menonaktifkan Git hooks Husky pada CI.    |
| `BACKEND_BASE_URL` | `http://127.0.0.1:8000` | Menyediakan nilai untuk konfigurasi Vite. |

File `.env` lokal tidak digunakan sebagai sumber konfigurasi yang di-commit. Gunakan `.env.example` sebagai referensi variable yang dibutuhkan.

**Persyaratan build yang harus diverifikasi:** `src/config/api.ts` membaca `import.meta.env.VITE_API_BASE_URL` tanpa fallback. Workflow CI yang diperiksa hanya mendeklarasikan `BACKEND_BASE_URL`. Kedua variable tidak otomatis menjadi setara. Build dapat berhasil meskipun nilai `VITE_API_BASE_URL` tidak tersedia dan aplikasi kemudian gagal saat runtime.

Untuk build validasi lokal/CI, contoh konfigurasi job yang dapat digunakan setelah disetujui dan diuji:

```yaml
env:
  HUSKY: "0"
  BACKEND_BASE_URL: "http://127.0.0.1:8000"
  VITE_API_BASE_URL: "http://127.0.0.1:8000/api/v1"
```

Contoh tersebut bukan konfigurasi production. Vite memasukkan variable `VITE_` yang digunakan aplikasi ke hasil build; jangan memasukkan secret. Untuk build yang ditujukan bagi lingkungan target, nilai harus sesuai dengan penggunaan `BACKEND_URL` dalam aplikasi. API relatif `/api/v1` dan akses storage harus didukung oleh infrastruktur target. Mengubah environment setelah static build tidak otomatis mengubah nilai yang telah tertanam.

### A.5 Quality gate dan integrasi perubahan

Sebelum merge, pastikan perubahan telah melalui Pull Request, review, dan validasi CI yang berhasil. Jalankan pemeriksaan lokal berikut dari root repository setelah environment disiapkan:

```bash
npm ci
npm run lint
npm run build
```

Periksa perubahan yang memengaruhi autentikasi, navigasi, API, dan fitur terkait melalui pengujian fungsional. Jika diperlukan, jalankan `npm run preview` untuk memeriksa hasil build; preview bukan web server production dan tidak menggantikan pengujian integrasi.

Aturan review dan merge merupakan prosedur kontribusi; pemberlakuannya secara otomatis bergantung pada konfigurasi branch protection/ruleset repository yang belum diverifikasi dalam dokumentasi ini.

### A.6 Penggunaan GitHub Actions

1. Buka repository frontend dan pilih tab **Actions**.
2. Pilih workflow **CI** dan run yang sesuai dengan branch atau commit.
3. Buka job **Frontend Validation** untuk memeriksa hasil setiap tahap.
4. Jika gagal, baca log tahap yang gagal dan perbaiki penyebabnya pada branch terkait.
5. Push perbaikan atau jalankan ulang workflow jika kegagalan bersifat sementara.
6. Pastikan hasil validasi sesuai dengan commit yang akan diintegrasikan.

### A.7 Penanganan kegagalan CI

| Gejala                                      | Pemeriksaan / tindakan                                                                                          |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Workflow tidak berjalan                     | Periksa event, branch target, dan konfigurasi trigger.                                                          |
| Instalasi gagal                             | Periksa versi Node.js, lockfile, dan pesan `npm ci`. Jangan menghapus lockfile tanpa alasan yang terverifikasi. |
| ESLint gagal                                | Perbaiki file dan aturan yang disebutkan pada log.                                                              |
| TypeScript gagal                            | Periksa tipe, import, dan konfigurasi project TypeScript.                                                       |
| Vite build gagal                            | Periksa environment variable, import, dan konfigurasi build.                                                    |
| Build berhasil tetapi aplikasi gagal dibuka | Periksa console browser, environment build, routing SPA, dan koneksi API.                                       |

Panduan diagnosis lebih lanjut tersedia pada [TROUBLESHOOTING.md](./TROUBLESHOOTING.md).

### A.8 Pemeliharaan CI

- Tinjau workflow saat versi Node.js, script npm, atau kebutuhan build berubah.
- Pertahankan konsistensi `package.json` dan `package-lock.json`.
- Uji perubahan workflow melalui Pull Request.
- Gunakan permission minimum dan hindari pencetakan informasi sensitif pada log.
- Perbarui dokumentasi ketika trigger, job, atau environment berubah.

## Bagian B — Continuous Delivery (CD)

_Bagian ini disediakan untuk dilengkapi berdasarkan implementasi workflow CD yang aktual. Konfigurasi, trigger, pengemasan, pengelolaan artifact, dan hasil validasi CD belum didokumentasikan di sini._

## Referensi internal

- [README](../README.md)
- [Panduan kontribusi](../CONTRIBUTING.md)
- [Konfigurasi aplikasi](./CONFIGURATION.md)
- [Arsitektur frontend](./ARCHITECTURE.md)
- [Troubleshooting](./TROUBLESHOOTING.md)
- [Workflow CI](../.github/workflows/ci.yml)
