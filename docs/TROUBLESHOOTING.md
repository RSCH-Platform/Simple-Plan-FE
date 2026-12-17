# Frontend Troubleshooting — Simple Plan

Panduan penanganan masalah frontend Simple Plan RS Citra Husada untuk pengembang dan pengelola aplikasi. Panduan ini mencakup pengembangan lokal, validasi kode, build, GitHub Actions, dan komunikasi API. Konfigurasi infrastruktur dan deployment production berada di luar cakupan panduan ini.

## 1. Pemeriksaan awal

Jalankan perintah berikut melalui PowerShell dari root repository `Simple-Plan-FE`.

```powershell
git status
git branch --show-current
node -v
npm -v
npm ls --depth=0
Get-ChildItem -Force .env*
```

Gunakan versi Node.js dan npm yang dijelaskan dalam [konfigurasi frontend](./CONFIGURATION.md). Pastikan branch sesuai dengan pekerjaan dan jangan menghapus perubahan lokal yang belum disimpan. Jangan menyertakan token, password, data pasien, atau isi konfigurasi sensitif dalam laporan masalah.

## 2. Instalasi dependencies

| Gejala                                       | Kemungkinan penyebab                                | Penanganan                                                                                   |
| -------------------------------------------- | --------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `npm` tidak dikenali                         | Node.js belum terpasang atau PATH belum sesuai      | Periksa instalasi Node.js, lalu buka ulang terminal.                                         |
| Module tidak ditemukan                       | Dependencies belum terpasang                        | Jalankan `npm ci`.                                                                           |
| `npm ci` gagal karena lockfile tidak sinkron | `package.json` dan `package-lock.json` tidak sesuai | Periksa perubahan kedua file; koordinasikan pembaruan lockfile jika memang diperlukan.       |
| Versi terpasang berbeda dari deklarasi       | Rentang SemVer menggunakan `^` atau `~`             | Periksa lockfile dan `npm ls --depth=0`; perbedaan dalam rentang yang diizinkan bukan error. |

```powershell
npm ci
npm ls --depth=0
```

`npm ci` mengganti direktori `node_modules` berdasarkan lockfile. Hentikan development server sebelum menjalankannya. Jangan menghapus lockfile atau melakukan update massal dependencies hanya untuk mengatasi error instalasi. Jika muncul `EBADENGINE`, periksa persyaratan Node.js dari package yang disebut dalam log.

## 3. Environment variables

### 3.1 File `.env` tidak tersedia

Setelah perubahan pengelolaan environment diintegrasikan, developer perlu menyiapkan `.env` lokal dari template yang tersedia. Jangan menimpa konfigurasi lokal yang sudah benar.

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

Contoh konfigurasi pengembangan lokal:

```dotenv
BACKEND_BASE_URL=http://127.0.0.1:8000
VITE_API_BASE_URL="${BACKEND_BASE_URL}/api/v1"
```

Sesuaikan alamat dengan backend yang digunakan. Restart Vite setelah perubahan environment. Untuk production, nilai environment build ditentukan bersama backend; jangan memasukkan secret pada variable `VITE_` karena nilainya dapat masuk ke bundle browser.

### 3.2 Error membaca `.replace()`

Jika muncul error seperti `Cannot read properties of undefined (reading 'replace')`, periksa lokasi error:

- `vite.config.ts`: memastikan `BACKEND_BASE_URL` tersedia saat konfigurasi Vite dimuat.
- `src/config/api.ts`: memastikan `VITE_API_BASE_URL` tersedia saat build atau development server dijalankan.

Kedua konfigurasi yang diperiksa menggunakan `.replace()` tanpa fallback. Build yang berhasil belum membuktikan bahwa seluruh environment runtime browser tersedia. Jika perubahan environment diperlukan untuk artifact, lakukan build ulang dan uji hasilnya di browser.

### 3.3 `.env` masih dilacak Git

```powershell
git ls-files -- .env
git check-ignore -v -- .env
```

Jika perintah pertama menampilkan `.env`, file masih dilacak. Aturan `.gitignore` tidak menghentikan tracking file yang sudah di-commit. Pastikan `.env` tidak dilacak, `.env` dan `.env.*` diabaikan, dan `.env.example` tetap dapat dilacak. Jika diperlukan, koordinasikan penghentian tracking dengan pengelola repository dan cadangkan konfigurasi lokal sebelum perubahan. Jika pernah ada secret dalam riwayat Git, koordinasikan rotasi secret dan penanganan riwayat bersama pengelola repository.

## 4. ESLint, Prettier, dan Husky

```powershell
npm run lint
npm run format:check
```

Periksa nama file dan nomor baris pada output ESLint. Perbaiki penyebab error, misalnya import tidak terpakai atau pelanggaran aturan hooks. Untuk formatting satu file, gunakan `npx prettier --write <path-file>` dengan mengganti placeholder sesuai file yang dituju. Hindari formatting seluruh repository jika tidak termasuk ruang lingkup task.

Husky menjalankan `npx lint-staged` sebelum commit. Jika commit gagal, baca log hook dan periksa staged changes menggunakan `git status` serta `git diff --cached`. Jalankan pemeriksaan ulang setelah perbaikan. Jangan melewati hook hanya untuk memaksakan commit. Pada CI, `HUSKY=0` digunakan karena validasi dilakukan melalui workflow.

## 5. TypeScript dan production build

```powershell
npm run build
```

Script build menjalankan `tsc -b && vite build`. Jika TypeScript gagal, Vite tidak melanjutkan build. Periksa tipe data, import, path alias `@/`, dan kapitalisasi nama file. Windows dapat menyamarkan perbedaan kapitalisasi yang menyebabkan error di runner Ubuntu.

### 5.1 Path eksternal pada tsconfig

Konfigurasi `tsconfig.app.json` yang diperiksa masih menyertakan dua path sementara menuju direktori di luar repository frontend. Ini merupakan temuan audit, bukan kegagalan build yang telah terbukti. Verifikasi kebutuhan file tersebut bersama tim sebelum menyederhanakan `include` menjadi `["src"]`. Pastikan build dapat berjalan pada checkout bersih tanpa bergantung pada file lokal di repository lain.

### 5.2 Peringatan ukuran bundle

Vite dapat memberikan peringatan ketika ukuran chunk melampaui batas konfigurasi. Peringatan ini bukan kegagalan build. Evaluasi ukuran bundle dan performa aktual; pertimbangkan lazy loading atau code splitting apabila diperlukan.

## 6. GitHub Actions (CI/CD)

Periksa konfigurasi workflow dan log job pada GitHub Actions. Rujuk panduan CI/CD untuk detail trigger dan tahapan pipeline.

| Gejala                                         | Penanganan                                                                                      |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Instalasi gagal                                | Baca log `Install dependencies`, periksa lockfile dan versi Node.js.                            |
| Lint gagal                                     | Jalankan `npm run lint` secara lokal dan perbaiki file terkait.                                 |
| Build gagal                                    | Baca log TypeScript/Vite, periksa import, kapitalisasi, dan environment.                        |
| Build sukses tetapi halaman hasil build kosong | Periksa console browser, environment build, request API, dan pemuatan asset.                    |
| Artifact belum tersedia                        | Periksa konfigurasi workflow penyediaan artifact, hasil job build, dan langkah upload artifact. |

### 6.1 Environment build

Pastikan workflow build menyediakan `BACKEND_BASE_URL` dan `VITE_API_BASE_URL` sesuai target. Konfigurasi CI yang diperiksa belum menunjukkan penyediaan variable kedua secara eksplisit. Untuk pengujian lokal saja, contoh nilai eksplisit adalah `VITE_API_BASE_URL=http://127.0.0.1:8000/api/v1`. Nilai production harus mengikuti arsitektur deployment backend, bukan menggunakan localhost secara otomatis.

Jangan menyatakan artifact siap deployment hanya berdasarkan status CI hijau. Pastikan build yang akan diserahkan dapat dijalankan dan konfigurasi sesuai target.

## 7. Koneksi API dan autentikasi

Frontend menggunakan base path API relatif `/api/v1`. Vite development proxy meneruskan `/api` dan `/storage` menuju `BACKEND_BASE_URL`. Periksa Network dan Console pada Developer Tools browser jika request gagal.

| Gejala                               | Kemungkinan penyebab                              | Penanganan                                                                              |
| ------------------------------------ | ------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Connection refused / failed to fetch | Backend belum berjalan atau tidak dapat dijangkau | Periksa alamat backend, jaringan, dan status layanan bersama pengelola layanan backend. |
| HTTP 404                             | Endpoint salah atau routing/proxy tidak sesuai    | Periksa URL request, metode HTTP, dan konfigurasi backend.                              |
| HTTP 401                             | Kredensial login salah atau sesi tidak valid      | Periksa pesan login; untuk sesi yang berakhir, login ulang.                             |
| HTTP 403                             | Akses ditolak oleh server                         | Periksa role dan permission bersama backend.                                            |
| HTTP 503                             | Layanan tidak tersedia atau maintenance           | Periksa status backend; jangan menganggapnya sebagai kesalahan password.                |
| File/gambar tidak muncul             | URL storage salah atau akses file bermasalah      | Periksa request `/storage`, URL yang diterima dan izin akses.                           |
| CORS                                 | Request lintas origin tidak diizinkan             | Periksa origin, proxy, dan konfigurasi backend; jangan menonaktifkan keamanan browser.  |

### 7.1 Mekanisme sesi

`AuthContext` membaca sesi dari `authStorage` yang menyimpan token dan user pada Local Storage. `ProtectedRoute` mengarahkan pengguna tanpa sesi ke `/login`, dan role yang tidak sesuai ke `/unauthorized` pada route dengan pembatasan eksplisit.

`apiFetch` menangani HTTP 401 dengan membersihkan sesi hanya jika token dan revisi sesi masih sesuai dengan request yang gagal. Utility tersebut tidak otomatis menambahkan Authorization header. HTTP 503 memicu event system unavailable; aplikasi memiliki `GlobalMaintenanceModal`. Login menggunakan penanganan respons tersendiri.

Jika sesi bermasalah, gunakan logout/login ulang. Jangan menyalin token ke issue, screenshot, atau chat. Pembatasan menu dan route frontend tidak menggantikan otorisasi backend.

## 8. Pengujian hasil build lokal

```powershell
npm run build
npm run preview
```

Buka URL yang ditampilkan terminal. Periksa halaman login, console browser, navigasi setelah login jika backend tersedia, dan pemuatan asset. Untuk artifact dari pipeline, gunakan paket build yang benar dan web server lokal yang sesuai; jangan mengganti artifact dengan build baru tanpa mencatat perbedaannya.

Vite preview bukan web server production. Keberhasilan preview tidak membuktikan konfigurasi server rumah sakit sudah benar. Karena aplikasi menggunakan `BrowserRouter`, web server production perlu mendukung fallback halaman SPA untuk route frontend tanpa mengganggu `/api` dan `/storage`. Konfigurasi production tersebut merupakan tanggung jawab backend.

## 9. Pelaporan masalah dan eskalasi

Catat informasi berikut saat membuat issue atau melaporkan kendala kepada pengelola komponen terkait:

| Informasi          | Isi                                                     |
| ------------------ | ------------------------------------------------------- |
| Judul              | Ringkasan masalah                                       |
| Lingkungan         | Lokal, CI, preview, atau production                     |
| Branch dan commit  | Branch aktif dan commit terkait                         |
| Langkah reproduksi | Urutan tindakan yang menyebabkan masalah                |
| Expected result    | Hasil yang diharapkan                                   |
| Actual result      | Hasil yang terjadi                                      |
| Bukti              | Log, screenshot, atau status HTTP yang telah disanitasi |
| Tindak lanjut      | Perbaikan, reviewer, atau pihak yang perlu dihubungi    |

Masalah komponen, routing, lint, dan build ditangani frontend. Masalah endpoint, otorisasi server, storage, jaringan production, dan deployment dikoordinasikan dengan backend. Gangguan bersama perlu ditelusuri dari kedua sisi sebelum menentukan penyebab.

## 10. Validasi setelah perbaikan

Ulangi langkah reproduksi pada lingkungan yang relevan. Untuk perubahan source code, jalankan lint dan build, lalu periksa fitur terdampak pada browser. Untuk masalah integrasi, verifikasi respons API dan akses resource menggunakan akun uji yang sesuai. Catat commit, lingkungan, hasil aktual dan batasan pengujian pada issue atau laporan pengujian, bukan pada panduan ini. Status CI berhasil tidak menggantikan pengujian fungsional.

## 11. Dokumentasi terkait

- [Konfigurasi frontend](./CONFIGURATION.md)
- [Arsitektur frontend](./ARCHITECTURE.md)
- [Panduan kontribusi](../CONTRIBUTING.md)
- [README](../README.md)
