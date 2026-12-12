# Panduan Instalasi

Panduan instalasi dan persiapan environment pengembangan lokal frontend **Simple Plan — Rumah Sakit Citra Husada**.

## 1. Kebutuhan Software

| Software | Versi / Keterangan                                                                       |
| -------- | ---------------------------------------------------------------------------------------- |
| Node.js  | `22.22.0` (sesuai konfigurasi CI/CD repository)                                          |
| npm      | Mengikuti bundle Node.js                                                                 |
| Git      | Untuk clone, branching, commit, dan Pull Request                                         |
| Editor   | Disarankan VS Code dengan ekstensi ESLint dan Prettier                                   |
| Backend  | Server API `simple-plan-api` (default `http://127.0.0.1:8000`) untuk pengujian integrasi |

Periksa versi yang terpasang:

```bash
node -v
npm -v
git --version
```

## 2. Clone Repository

```bash
git clone https://github.com/RSCH-Platform/Simple-Plan-FE.git
cd Simple-Plan-FE
git checkout develop
```

## 3. Instalasi Dependencies

Gunakan `npm ci` agar versi package sesuai `package-lock.json`:

```bash
npm ci
```

Alternatif apabila perlu menambahkan atau memperbarui package saat pengembangan:

```bash
npm install
```

Instalasi juga menjalankan script `prepare` untuk mengaktifkan Git hooks **Husky** (`lint-staged` dengan ESLint dan Prettier).

## 4. Persiapan Environment Variable

Salin `.env.example` menjadi `.env` pada root repository:

```powershell
# PowerShell (Windows)
Copy-Item .env.example .env
```

```bash
# Bash (Linux/macOS/WSL)
cp .env.example .env
```

Isi referensi dari `.env.example`:

```env
# Backend server URL
BACKEND_BASE_URL=http://127.0.0.1:8000

# Frontend API base URL
VITE_API_BASE_URL="${BACKEND_BASE_URL}/api/v1"
```

> **Penting:** File `.env` tidak di-commit ke repository Git. Sesuaikan `BACKEND_BASE_URL` dan `VITE_API_BASE_URL` dengan alamat backend yang digunakan. Jangan memasukkan token, password, atau kredensial rahasia ke variable berawalan `VITE_` karena nilainya akan tertanam pada hasil static build.

## 5. Menjalankan Development Server

```bash
npm run dev
```

Buka URL lokal yang ditampilkan Vite di terminal (default: `http://localhost:5173`).

## 6. Menjalankan Production Build

Pastikan pemeriksaan tipe TypeScript dan bundling Vite berjalan tanpa error:

```bash
npm run build
```

Script `build` menjalankan `tsc -b && vite build` dan menghasilkan paket statis pada direktori `dist/`.

## 7. Pemeriksaan Kualitas Kode (Opsional Sebelum Commit)

```bash
npm run lint
npm run format:check
```

## Referensi Internal

- [README](../README.md)
- [Konfigurasi Aplikasi](./CONFIGURATION.md)
- [Arsitektur Frontend](./ARCHITECTURE.md)
- [CI/CD Pipeline](./CI-CD.md)
- [Panduan Deployment](./DEPLOYMENT.md)
- [Panduan Maintenance](./MAINTENANCE.md)
- [Troubleshooting](./TROUBLESHOOTING.md)
