# Panduan Kontribusi

Dokumen ini menjelaskan standar pengembangan dan kontribusi pada repository frontend Simple Plan. Panduan berlaku bagi seluruh developer dan maintainer yang melakukan perubahan pada aplikasi.

## 1. Persiapan pengembangan

Ikuti [README.md](README.md) untuk instalasi dan konfigurasi environment. Gunakan versi Node.js yang sesuai dengan CI dan `npm ci` untuk memasang dependencies berdasarkan lockfile. Jangan menyimpan kredensial maupun konfigurasi environment lokal ke repository.

## 2. Strategi branch

| Branch                 | Kegunaan                                                   |
| ---------------------- | ---------------------------------------------------------- |
| `main`                 | Kode stabil untuk release                                  |
| `develop`              | Integrasi pengembangan                                     |
| `feature/<nama-task>`  | Pengembangan fitur                                         |
| `fix/<nama-task>`      | Perbaikan bug                                              |
| `refactor/<nama-task>` | Perubahan struktur tanpa perubahan perilaku yang disengaja |
| `ci/<nama-task>`       | Konfigurasi pipeline                                       |
| `docs/<nama-task>`     | Dokumentasi                                                |

Branch kerja dibuat dari `develop` terbaru. Perubahan diintegrasikan melalui Pull Request menuju `develop`. Integrasi release ke `main` mengikuti prosedur release yang berlaku. Hindari perubahan langsung pada `main` dan `develop`.

## 3. Workflow pengembangan

### 3.1 Persiapkan branch

Pastikan perubahan lokal telah disimpan atau diselesaikan sebelum berpindah branch.

```bash
git status
git switch develop
git pull --ff-only origin develop
git switch -c feature/<nama-task>
```

Sesuaikan prefix branch dengan jenis pekerjaan.

### 3.2 Implementasi

Kerjakan perubahan sesuai ruang lingkup task. Ikuti struktur berbasis fitur, gunakan komponen bersama yang sesuai, dan pertahankan kompatibilitas kontrak API. Koordinasikan perubahan routing, hak akses, komponen bersama, konfigurasi build, dan kontrak API dengan pihak terkait.

### 3.3 Validasi lokal

```bash
npm run lint
npm run build
```

Gunakan `npm run format:check` untuk memeriksa formatting. Untuk memperbaiki formatting file tertentu, gunakan `npx prettier --write <path-file>`. Jalankan pengujian fungsional yang relevan dengan perubahan, termasuk skenario hak akses, error API, dan tampilan responsif apabila terdampak. Jangan menganggap build yang berhasil sebagai bukti seluruh fitur berfungsi.

### 3.4 Commit dan push

```bash
git status
git add <path-file>
git diff --cached
git commit -m "feat: tambah fitur terkait"
git push -u origin feature/<nama-task>
```

Periksa perubahan yang akan di-commit. Hindari memasukkan file environment, hasil build, dependencies terpasang, atau perubahan yang tidak berkaitan dengan task.

### 3.5 Pull Request

Buat Pull Request menuju `develop`, sertakan deskripsi, alasan perubahan, hasil pengujian, dan batasan yang masih diketahui. Untuk perubahan visual, sertakan screenshot apabila membantu review.

### 3.6 Review dan merge

Perubahan harus diperiksa oleh developer lain sebelum merge. Pastikan pemeriksaan CI yang relevan berhasil, konflik diselesaikan, dan masukan reviewer ditindaklanjuti. Jangan melewati pemeriksaan yang gagal tanpa investigasi dan persetujuan yang sesuai.

## 4. Konvensi commit

Gunakan Conventional Commits dengan format `<type>: <deskripsi>`.

| Type       | Penggunaan                          |
| ---------- | ----------------------------------- |
| `feat`     | Fitur baru                          |
| `fix`      | Perbaikan bug                       |
| `refactor` | Perubahan struktur kode             |
| `style`    | Formatting tanpa perubahan logika   |
| `chore`    | Konfigurasi dan pemeliharaan        |
| `docs`     | Dokumentasi                         |
| `test`     | Penambahan atau perubahan pengujian |
| `ci`       | Konfigurasi pipeline                |
| `perf`     | Optimasi performa                   |

Contoh:

```text
feat: tambah navigasi sidebar
fix: perbaiki validasi formulir inventaris
refactor: rapikan komponen layout
docs: update frontend configuration guide
ci: configure frontend validation
```

Hindari pesan yang terlalu umum seperti `update`, `fix`, atau `final`.

## 5. Standar kode dan struktur

- Gunakan TypeScript dan definisi tipe yang sesuai dengan data aplikasi.
- Tempatkan kode khusus fitur dalam `src/features/` dan komponen bersama pada direktori yang relevan di `src/components/`.
- Pertahankan struktur `ui/` dan `ui/ui-template/` yang berlaku saat ini; jangan menggabungkan komponen tanpa pemeriksaan kompatibilitas.
- Gunakan alias `@/` sesuai konfigurasi project dan perhatikan kapitalisasi path import.
- Ikuti konfigurasi ESLint dan Prettier yang tersedia. Husky menjalankan `lint-staged` pada pre-commit untuk file yang sesuai konfigurasi.
- Perbarui `package-lock.json` bersama `package.json` apabila dependencies sengaja diubah. Hindari pembaruan dependencies yang tidak terkait.

Detail: [coding convention](docs/decisions/002-coding-convention.md), [konfigurasi](docs/CONFIGURATION.md), dan [arsitektur](docs/ARCHITECTURE.md).

## 6. Continuous Integration

GitHub Actions menjalankan validasi frontend menggunakan Node.js, `npm ci`, `npm run lint`, dan `npm run build`. Workflow CI yang menjadi acuan berada di `.github/workflows/ci.yml`.

Pada konfigurasi yang telah diperiksa, push ke `main`, `develop`, `feature/**`, `fix/**`, `refactor/**`, dan `ci/**` memicu CI; Pull Request menuju `main` atau `develop` juga memicu CI. Push ke branch `docs/**` tidak termasuk trigger tersebut, tetapi Pull Request ke branch tujuan yang sesuai tetap menjalankan CI. Workflow juga dapat dijalankan secara manual sesuai izin repository.

Jika pemeriksaan gagal, buka log GitHub Actions, identifikasi tahap yang gagal, lakukan perbaikan pada branch kerja, dan jalankan kembali validasi. Keberhasilan CI tidak sama dengan keberhasilan deployment atau pengujian integrasi. Untuk detail pipeline CI dan CD (`.github/workflows/cd.yml`), lihat [CI-CD.md](docs/CI-CD.md).

## 7. Keamanan dan integrasi

- Jangan commit `.env`, token, password, private key, atau data sensitif.
- Gunakan `.env.example` sebagai template konfigurasi tanpa kredensial.
- Jangan menempatkan secret di variable `VITE_` karena dapat terekspos pada bundle browser.
- Hindari menyertakan data pasien, data pengguna, atau informasi internal sensitif dalam screenshot, log, issue, dan contoh pengujian.
- Pembatasan akses frontend bukan pengganti otorisasi backend. Perubahan hak akses dan kontrak API harus dikoordinasikan dengan pengelola backend.

## 8. Checklist Pull Request

- [ ] Perubahan sesuai ruang lingkup task.
- [ ] Tidak ada file atau informasi sensitif yang ikut di-commit.
- [ ] ESLint dan production build berhasil.
- [ ] Pengujian fungsional yang relevan telah dilakukan.
- [ ] Dokumentasi diperbarui apabila konfigurasi atau perilaku berubah.
- [ ] CI berhasil dan hasil review ditindaklanjuti sebelum merge.

## 9. Pemeliharaan dokumentasi

Perbarui dokumen teknis ketika struktur, konfigurasi, pipeline, atau prosedur pengembangan berubah. Dokumentasikan batasan yang masih diketahui tanpa mencampurkan riwayat pekerjaan individu. Untuk panduan instalasi, deployment, maintenance, dan diagnosis masalah, lihat [INSTALLATION.md](docs/INSTALLATION.md), [DEPLOYMENT.md](docs/DEPLOYMENT.md), [MAINTENANCE.md](docs/MAINTENANCE.md), dan [TROUBLESHOOTING.md](docs/TROUBLESHOOTING.md). Untuk strategi branch, lihat [ADR-001](docs/decisions/001-git-workflow.md).
