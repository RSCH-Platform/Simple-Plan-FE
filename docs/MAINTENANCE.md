# Panduan Maintenance

Panduan pemeliharaan rutin frontend **Simple Plan — Rumah Sakit Citra Husada** untuk menjaga stabilitas aplikasi, kualitas kode, dan kelancaran pipeline CI/CD.

## 1. Prosedur Pembaruan Aplikasi

1. Pastikan tidak ada perubahan lokal yang belum diamankan (`git status`).
2. Ambil pembaruan terbaru dari branch `develop`:

   ```bash
   git checkout develop
   git pull origin develop
   ```

3. Sinkronkan dependencies apabila `package-lock.json` ikut berubah:

   ```bash
   npm ci
   ```

4. Jalankan validasi lokal:

   ```bash
   npm run lint
   npm run build
   ```

5. Lakukan pengujian fungsional pada fitur yang terdampak perubahan sebelum merilis ulang build lokal.

## 2. Prosedur Pembaruan Dependencies

1. Periksa status kerentanan dan versi package:

   ```bash
   npm audit
   npm outdated
   ```

2. Lakukan pembaruan secara bertahap pada branch terpisah (mis. `chore/update-dependencies`), hindari menggabungkan pembaruan major dependency bersama fitur baru.
3. Pastikan `package.json` dan `package-lock.json` selalu di-commit bersamaan.
4. Setelah update, jalankan pemeriksaan lengkap:

   ```bash
   npm ci
   npm run lint
   npm run build
   ```

5. Uji alur utama aplikasi (login, navigasi sidebar, CRUD modul utama, upload/download file) sebelum membuat Pull Request ke `develop`.

## 3. Pemeriksaan Kualitas Kode

Repository menggunakan **ESLint**, **TypeScript**, **Prettier**, dan **Husky (`lint-staged`)**:

| Pemeriksaan        | Perintah               | Fungsi                                                          |
| ------------------ | ---------------------- | --------------------------------------------------------------- |
| ESLint             | `npm run lint`         | Memeriksa aturan kualitas kode dan potensi bug React/TypeScript |
| Prettier (cek)     | `npm run format:check` | Memeriksa konsistensi format kode                               |
| Prettier (rapikan) | `npm run format`       | Merapikan format seluruh file                                   |
| TypeScript & Build | `npm run build`        | Menjalankan `tsc -b && vite build`                              |

Pastikan setiap perubahan kode lolos `lint` dan `build` sebelum membuat Pull Request.

## 4. Pemeriksaan Workflow CI/CD

1. Buka tab **Actions** pada repository `RSCH-Platform/Simple-Plan-FE`.
2. Pantau status dua workflow utama:
   - **CI** (`.github/workflows/ci.yml`): validasi `npm ci`, `npm run lint`, dan `npm run build` pada push/PR.
   - **CD** (`.github/workflows/cd.yml`): pembuatan dan pengunggahan build artifact `dist/` setelah **CI** berhasil pada branch `develop` atau `main`.
3. Jika workflow gagal:
   - Buka job yang gagal dan baca log langkah terakhir yang berwarna merah.
   - Perbaiki penyebab pada branch terkait (bukan langsung di `develop`/`main`), uji ulang secara lokal, lalu push perbaikan.
4. Perbarui dokumen [CI-CD.md](./CI-CD.md) setiap kali versi Node.js, trigger, environment, atau nama artifact berubah.

## 5. Penanganan Bug dan Hotfix

1. Catat detail bug: modul/halaman, role pengguna, langkah reproduksi, pesan error console/API, serta screenshot.
2. Buat branch baru dari `develop` terbaru (mis. `fix/{nama-masalah}` atau sesuai standar finalisasi `fix/finalization-sprint-{nomor}-{developer}`).
3. Lakukan perbaikan terfokus tanpa mengubah modul lain yang tidak terkait.
4. Verifikasi secara lokal dengan `npm run lint` dan `npm run build`, serta uji skenario bug yang diperbaiki.
5. Buat Pull Request menuju `develop` dengan deskripsi permasalahan, perubahan yang dilakukan, dan hasil validasi.
6. Pastikan pemeriksaan CI berhasil dan telah di-review developer lain sebelum merge.

## 6. Rutinitas Pemeliharaan Frontend

- **Mingguan / setiap sprint:** Cek PR tertunda, pastikan branch `develop` selalu hijau di GitHub Actions, dan bersihkan branch lama yang sudah di-merge.
- **Berkala:** Periksa `npm audit`, sinkronkan dokumentasi teknis (`docs/`) dengan perubahan fitur/API terbaru, dan pastikan file `.env` tidak pernah masuk ke riwayat Git.
- **Sebelum rilis:** Unduh dan uji artifact terbaru dari workflow **CD** sesuai panduan di [DEPLOYMENT.md](./DEPLOYMENT.md).

## Referensi Internal

- [Panduan Instalasi](./INSTALLATION.md)
- [Panduan Deployment](./DEPLOYMENT.md)
- [CI/CD Pipeline](./CI-CD.md)
- [Konfigurasi Aplikasi](./CONFIGURATION.md)
- [Troubleshooting](./TROUBLESHOOTING.md)
- [Panduan Kontribusi](../CONTRIBUTING.md)
