# Simple Plan — Frontend

Simple Plan merupakan aplikasi berbasis web untuk mendukung pengelolaan layanan dan operasional internal Rumah Sakit Citra Husada. Repository ini berisi aplikasi frontend yang menyediakan antarmuka pengguna dan berkomunikasi dengan backend melalui API.

## Fitur

- Dashboard sesuai peran pengguna.
- Master data pengguna.
- Helpdesk TIK dan Sarpras.
- Inventaris aset TIK dan Sarpras.
- Notifikasi.
- Maintenance aset.
- Back up data dan pemulihan.
- Pengelolaan request desain grafis.
- Laporan.

Ketersediaan menu dan aktivitas mengikuti hak akses pengguna.

## Teknologi

| Teknologi               | Kegunaan                                   |
| ----------------------- | ------------------------------------------ |
| React                   | Antarmuka pengguna                         |
| TypeScript              | Pengembangan dengan pemeriksaan tipe       |
| Vite                    | Development server dan production build    |
| Tailwind CSS            | Styling dan responsive layout              |
| React Router DOM        | Routing aplikasi                           |
| npm                     | Pengelolaan dependencies                   |
| ESLint, Prettier, Husky | Validasi kode, formatting, dan Git hooks   |
| GitHub Actions          | Validasi kode (CI) dan build artifact (CD) |

Versi dependencies dan konfigurasi selengkapnya tersedia pada [CONFIGURATION.md](docs/CONFIGURATION.md).

## Persiapan

- Git.
- Node.js 22.22.0 (versi yang digunakan pada CI).
- npm 10.9.4 (versi referensi lingkungan pengembangan).
- Backend Simple Plan yang dapat diakses untuk menjalankan fitur terintegrasi.

## Menjalankan aplikasi

Clone repository menggunakan URL yang diberikan pengelola repository, kemudian masuk ke direktori hasil clone.

```bash
git clone <repository-url>
cd <repository-name>
npm ci
```

Salin `.env.example` menjadi `.env`. Pada PowerShell:

```powershell
Copy-Item .env.example .env
```

Pada Bash:

```bash
cp .env.example .env
```

Sesuaikan konfigurasi dengan lingkungan backend. Contoh untuk pengembangan lokal:

```dotenv
BACKEND_BASE_URL=http://127.0.0.1:8000
VITE_API_BASE_URL="${BACKEND_BASE_URL}/api/v1"
```

Jangan commit file `.env` atau memasukkan kredensial rahasia ke environment variable frontend. Jalankan aplikasi:

```bash
npm run dev
```

Buka URL yang ditampilkan Vite. Fitur yang membutuhkan API memerlukan backend aktif.

## Perintah pengembangan

| Perintah               | Keterangan                                  |
| ---------------------- | ------------------------------------------- |
| `npm ci`               | Instalasi dependencies berdasarkan lockfile |
| `npm run dev`          | Menjalankan development server              |
| `npm run lint`         | Pemeriksaan ESLint                          |
| `npm run format:check` | Pemeriksaan formatting                      |
| `npm run format`       | Formatting project                          |
| `npm run build`        | Validasi TypeScript dan production build    |
| `npm run preview`      | Pratinjau hasil build secara lokal          |

Hasil production build berada pada `dist/`. Preview lokal bukan server production dan bukan bukti keberhasilan integrasi API. Konfigurasi environment saat build, routing SPA, API dan storage pada lingkungan production harus sesuai dengan infrastruktur yang digunakan. Deployment ke server dikelola oleh pihak yang bertanggung jawab atas infrastruktur aplikasi.

## Struktur project

```text
src/
├── assets/       # Aset yang digunakan source code
├── components/   # Komponen bersama, UI, layout dan auth guard
├── config/       # Konfigurasi API
├── features/     # Modul berdasarkan fitur
├── layouts/      # Application shell
├── lib/          # Utilitas bersama dan API fetch
├── pages/        # Halaman umum
├── types/        # Definisi tipe bersama
├── utils/        # Fungsi pendukung
├── App.tsx       # Routing aplikasi
└── main.tsx      # Entry point
```

Detail arsitektur tersedia pada [ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Kontribusi

Pengembangan dilakukan melalui branch kerja yang dibuat dari `develop` dan diintegrasikan melalui Pull Request. Branch `main` digunakan untuk kode stabil. Ikuti [CONTRIBUTING.md](CONTRIBUTING.md) untuk aturan branch, commit, review, dan validasi.

## Dokumentasi

- [Panduan instalasi](docs/INSTALLATION.md)
- [Panduan kontribusi](CONTRIBUTING.md)
- [Konfigurasi aplikasi](docs/CONFIGURATION.md)
- [Arsitektur frontend](docs/ARCHITECTURE.md)
- [Pipeline CI/CD](docs/CI-CD.md)
- [Prosedur deployment](docs/DEPLOYMENT.md)
- [Panduan maintenance](docs/MAINTENANCE.md)
- [Troubleshooting](docs/TROUBLESHOOTING.md)
- [ADR-001: Strategi Git workflow](docs/decisions/001-git-workflow.md)
- [ADR-002: Coding convention](docs/decisions/002-coding-convention.md)
