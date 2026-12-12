# Frontend Configuration

Dokumen ini menjelaskan konfigurasi teknis frontend Simple Plan RS Citra Husada untuk pengembangan, validasi kode, dan persiapan build. Konfigurasi infrastruktur dan deployment production berada di luar cakupan dokumen ini.

## 1. Lingkungan pengembangan

| Komponen         | Versi yang digunakan   |
| ---------------- | ---------------------- |
| Node.js          | 22.22.0 (lokal dan CI) |
| npm              | 10.9.4 (lokal)         |
| React            | 19.2.8                 |
| TypeScript       | 6.0.3                  |
| Vite             | 8.3.5                  |
| Tailwind CSS     | 4.3.3                  |
| React Router DOM | 7.18.3                 |

Versi package aktual diambil dari hasil `npm ls --depth=0` pada 11 Desember 2026. Versi npm pada runner CI belum diperiksa secara terpisah.

Gunakan `npm ci` untuk memasang dependencies berdasarkan `package-lock.json`. File `package.json` mendeklarasikan rentang versi, sedangkan `package-lock.json` mencatat versi yang telah di-resolve. Jangan menghapus lockfile atau memperbarui dependencies tanpa kebutuhan yang jelas.

## 2. Dependencies

### 2.1 Dependencies aplikasi

| Package               | Deklarasi | Terpasang | Fungsi                           |
| --------------------- | --------- | --------- | -------------------------------- |
| `@headlessui/react`   | ^2.2.10   | 2.2.10    | Komponen UI tanpa styling bawaan |
| `@tabler/icons-react` | ^3.48.0   | 3.48.0    | Ikon                             |
| `@tailwindcss/vite`   | ^4.3.3    | 4.3.3     | Integrasi Tailwind dengan Vite   |
| `date-fns`            | ^4.4.0    | 4.4.0     | Pengolahan tanggal               |
| `html5-qrcode`        | ^2.3.8    | 2.3.8     | Pemindaian QR dan barcode        |
| `lucide-react`        | ^1.61.0   | 1.61.0    | Ikon                             |
| `react`               | ^19.2.8   | 19.2.8    | Library antarmuka                |
| `react-day-picker`    | ^10.0.1   | 10.0.1    | Komponen pemilihan tanggal       |
| `react-dom`           | ^19.2.8   | 19.2.8    | Rendering React pada DOM         |
| `react-router-dom`    | ^7.18.3   | 7.18.3    | Routing aplikasi                 |
| `tailwindcss`         | ^4.3.3    | 4.3.3     | Styling antarmuka                |

### 2.2 DevDependencies

| Package                       | Deklarasi | Terpasang | Fungsi                             |
| ----------------------------- | --------- | --------- | ---------------------------------- |
| `@eslint/js`                  | ^10.0.1   | 10.0.1    | Aturan ESLint JavaScript           |
| `@testing-library/jest-dom`   | ^7.0.1    | 7.0.1     | Assertion DOM                      |
| `@testing-library/react`      | ^16.3.3   | 16.3.3    | Pengujian komponen React           |
| `@testing-library/user-event` | ^14.6.7   | 14.6.7    | Simulasi interaksi pengguna        |
| `@types/node`                 | ^24.13.3  | 24.13.3   | Definisi tipe Node.js              |
| `@types/react`                | ^19.2.18  | 19.2.18   | Definisi tipe React                |
| `@types/react-dom`            | ^19.2.4   | 19.2.5    | Definisi tipe React DOM            |
| `@vitejs/plugin-react`        | ^6.1.0    | 6.1.1     | Integrasi React dengan Vite        |
| `clsx`                        | ^2.1.1    | 2.1.1     | Penyusunan class CSS               |
| `eslint`                      | ^10.9.0   | 10.9.1    | Pemeriksaan kode                   |
| `eslint-plugin-react-hooks`   | ^7.1.1    | 7.1.1     | Aturan React Hooks                 |
| `eslint-plugin-react-refresh` | ^0.5.4    | 0.5.5     | Aturan React Refresh               |
| `globals`                     | ^17.11.0  | 17.11.0   | Definisi global environment        |
| `husky`                       | ^9.1.7    | 9.1.7     | Git hooks                          |
| `jsdom`                       | ^29.1.1   | 29.1.1    | Simulasi DOM untuk testing         |
| `lint-staged`                 | ^17.4.1   | 17.4.1    | Pemeriksaan file staged            |
| `prettier`                    | ^3.9.6    | 3.9.6     | Formatting kode                    |
| `tailwind-merge`              | ^3.6.0    | 3.6.0     | Penggabungan class Tailwind        |
| `typescript`                  | ~6.0.2    | 6.0.3     | Pemeriksaan tipe                   |
| `typescript-eslint`           | ^8.67.0   | 8.68.0    | Integrasi TypeScript dengan ESLint |
| `vite`                        | ^8.2.2    | 8.3.5     | Development server dan build       |
| `vitest`                      | ^5.0.2    | 5.0.5     | Framework pengujian                |

Deklarasi versi mengacu pada `package.json` yang diperiksa selama finalisasi; tabel versi terpasang merupakan snapshot lokal, bukan hasil verifikasi lockfile atau runner CI. Perbedaan dalam rentang SemVer yang diizinkan merupakan hal normal.

## 3. Environment variables

Siapkan `.env` di root repository berdasarkan `.env.example`.

```bash
cp .env.example .env
```

Pada PowerShell:

```powershell
Copy-Item .env.example .env
```

Jalankan perintah tersebut hanya jika `.env` belum tersedia, agar konfigurasi lokal tidak tertimpa.

Contoh konfigurasi pengembangan:

```dotenv
BACKEND_BASE_URL=http://127.0.0.1:8000
VITE_API_BASE_URL="${BACKEND_BASE_URL}/api/v1"
```

| Variable            | Fungsi                                                           | Penggunaan          |
| ------------------- | ---------------------------------------------------------------- | ------------------- |
| `BACKEND_BASE_URL`  | Alamat backend untuk target proxy                                | `vite.config.ts`    |
| `VITE_API_BASE_URL` | Alamat API absolut yang digunakan untuk memperoleh `BACKEND_URL` | `src/config/api.ts` |

Kedua variable harus tersedia pada proses build sesuai konfigurasi saat ini. Variable dengan prefix `VITE_` dapat masuk ke bundle frontend dan tidak boleh berisi secret. Perubahan variable build-time memerlukan build ulang.

### 3.1 Pengelolaan file environment

- `.env` dan varian environment lokal tidak dimasukkan ke commit.
- `.env.example` disimpan di repository sebagai template tanpa kredensial.
- Aturan `.gitignore` yang diajukan dalam PR perbaikan environment:

```gitignore
.env
.env.*
!.env.example
```

File `.env` tidak boleh dilacak Git. Jika kredensial pernah tercatat dalam riwayat commit, koordinasikan rotasi dan penanganannya dengan pengelola repository.

## 4. Konfigurasi Vite

File utama: `vite.config.ts`.

Konfigurasi menggunakan `defineConfig` dan `loadEnv` untuk membaca environment berdasarkan mode. Plugin React dan Tailwind CSS digunakan untuk pengembangan dan build. Alias `@` mengarah ke `src/`.

| Path proxy development | Target             | Pengaturan           |
| ---------------------- | ------------------ | -------------------- |
| `/api`                 | `BACKEND_BASE_URL` | `changeOrigin: true` |
| `/storage`             | `BACKEND_BASE_URL` | `changeOrigin: true` |

Vite menyediakan development server untuk pengembangan lokal. Konfigurasi ini tidak menentukan port layanan production.

Proxy development bukan konfigurasi reverse proxy production. Konfigurasi host sementara yang hanya digunakan pada perubahan lokal tidak dijadikan standar project dalam dokumen ini.

## 5. Konfigurasi API

File `src/config/api.ts` menetapkan `API_BASE_URL` sebagai `/api/v1` (relatif terhadap origin frontend). Nilai `BACKEND_URL` diperoleh dari `VITE_API_BASE_URL` dengan menghapus trailing slash dan suffix `/api/v1`.

File `src/lib/apiFetch.ts` menyediakan wrapper `fetch` untuk penanganan respons API:

- Respons `503`: memicu event system unavailable.
- Respons `401`: membersihkan autentikasi jika token pada request sesuai dengan token aktif dan revisi autentikasi belum berubah.
- Respons dikembalikan kepada pemanggil. Wrapper ini tidak otomatis menambahkan Authorization header; pemanggil harus menyediakan header jika dibutuhkan.

Pada development, request relatif dapat diteruskan oleh proxy Vite. Pada production, tim backend perlu memastikan `/api/v1` dan akses resource `/storage` tersedia sesuai kebutuhan aplikasi. Penggunaan `BACKEND_URL` pada seluruh fitur belum diaudit dalam dokumen ini.

## 6. Konfigurasi TypeScript

| File                 | Fungsi                                     |
| -------------------- | ------------------------------------------ |
| `tsconfig.json`      | Referensi konfigurasi aplikasi dan Node.js |
| `tsconfig.app.json`  | Konfigurasi source code React              |
| `tsconfig.node.json` | Konfigurasi `vite.config.ts`               |

Konfigurasi aplikasi menggunakan target ES2023, JSX `react-jsx`, module `esnext`, module resolution `bundler`, alias `@/*` menuju `./src/*`, dan `noEmit: true`. Konfigurasi Node.js menggunakan target ES2023 dan module `nodenext`. Keduanya mengaktifkan pemeriksaan unused locals, unused parameters, erasable syntax, dan fallthrough pada switch.

Validasi tipe dilakukan melalui `tsc -b` sebagai bagian dari perintah build.

Catatan: `tsconfig.app.json` yang diperiksa masih menyertakan dua path file eksternal di luar repository frontend. Kebutuhan path tersebut harus diverifikasi sebelum dihapus agar build tidak bergantung pada struktur direktori komputer tertentu.

## 7. Code quality dan formatting

### 7.1 ESLint

File `eslint.config.js` menggunakan aturan JavaScript recommended, TypeScript ESLint recommended, React Hooks recommended, dan React Refresh untuk Vite. Aturan diterapkan pada file `.ts` dan `.tsx`, dengan browser globals. Folder `dist` dikecualikan.

```bash
npm run lint
```

### 7.2 Prettier

File `.prettierrc` menetapkan aturan berikut:

| Pengaturan        | Nilai    |
| ----------------- | -------- |
| Semicolon         | `true`   |
| Single quote      | `false`  |
| Tab width         | `2`      |
| Trailing comma    | `all`    |
| Print width       | `100`    |
| Bracket spacing   | `true`   |
| Arrow parentheses | `always` |
| End of line       | `auto`   |
| JSX single quote  | `false`  |

File `.prettierignore` mengecualikan `node_modules`, `dist`, dan `package-lock.json`.

```bash
npm run format:check
npm run format
```

Perintah `format` mengubah file secara langsung. Jalankan hanya bila diperlukan dan periksa diff sebelum commit.

### 7.3 Husky dan lint-staged

Script `prepare` menjalankan Husky. Hook `.husky/pre-commit` menjalankan `npx lint-staged`.

| File staged            | Pemeriksaan                                 |
| ---------------------- | ------------------------------------------- |
| `.ts`, `.tsx`          | `eslint --fix`, kemudian `prettier --write` |
| `.json`, `.css`, `.md` | `prettier --write`                          |

Pada CI, Husky dinonaktifkan melalui `HUSKY=0` karena pemeriksaan dilakukan langsung oleh workflow.

## 8. Npm scripts

| Perintah               | Fungsi                                                            |
| ---------------------- | ----------------------------------------------------------------- |
| `npm ci`               | Instalasi berdasarkan lockfile                                    |
| `npm run dev`          | Menjalankan development server                                    |
| `npm run lint`         | Pemeriksaan ESLint                                                |
| `npm run build`        | Validasi TypeScript dan production build (`tsc -b && vite build`) |
| `npm run preview`      | Meninjau hasil build secara lokal                                 |
| `npm run format`       | Formatting file                                                   |
| `npm run format:check` | Pemeriksaan formatting tanpa mengubah file                        |
| `npm run prepare`      | Inisialisasi Husky                                                |

Hasil build tersimpan pada folder `dist/`. Preview digunakan untuk pengujian lokal, bukan sebagai web server production. Vitest tersedia sebagai dependency, tetapi belum terdapat script `test` dalam `package.json` yang diperiksa dan pengujian otomatis belum menjadi tahap CI saat ini.

## 9. Konfigurasi CI

Workflow `.github/workflows/ci.yml` menjalankan validasi pada Ubuntu menggunakan Node.js 22.22.0, npm caching, `npm ci`, `npm run lint`, dan `npm run build`. Timeout job adalah 15 menit, dengan permission `contents: read`.

Workflow berjalan pada push ke `main`, `develop`, `feature/**`, `fix/**`, `refactor/**`, dan `ci/**`; Pull Request menuju `main` atau `develop`; serta trigger manual.

Konfigurasi environment workflow yang diperiksa menyediakan `HUSKY=0` dan `BACKEND_BASE_URL=http://127.0.0.1:8000`. Setelah `.env` tidak lagi dilacak, `VITE_API_BASE_URL` juga perlu disediakan pada build yang menghasilkan aplikasi untuk dijalankan. Build yang berhasil saja tidak membuktikan bahwa semua environment variable tersedia saat aplikasi dijalankan.

## 10. Validasi konfigurasi

Sebelum menggunakan hasil build, pastikan dependencies sesuai lockfile, environment build lengkap, lint dan build berhasil, serta aplikasi dapat dijalankan pada browser. Verifikasi koneksi API, akses resource dan routing pada lingkungan target. Gunakan alamat contoh localhost hanya untuk pengembangan lokal. Konfigurasi web server dan deployment production mengikuti dokumentasi infrastruktur yang berlaku.

## 11. Referensi internal

- `package.json` dan `package-lock.json`
- `.env.example` dan `.gitignore`
- `vite.config.ts` dan `tsconfig*.json`
- `src/config/api.ts` dan `src/lib/apiFetch.ts`
- `eslint.config.js`, `.prettierrc`, `.prettierignore`, dan `.husky/pre-commit`
- `.github/workflows/ci.yml`
- [Panduan kontribusi](../CONTRIBUTING.md)
- [Strategi Git](decisions/001-git-workflow.md)
- [Konvensi kode](decisions/002-coding-convention.md)
