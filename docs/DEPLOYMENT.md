# Prosedur Deployment

Panduan deployment lokal frontend **Simple Plan — Rumah Sakit Citra Husada** menggunakan hasil production build atau build artifact dari GitHub Actions.

> **Catatan ruang lingkup:** Prosedur deployment ke server production rumah sakit (Docker image, Docker Compose, reverse proxy, dan domain RS) akan ditambahkan setelah metode deployment production dikonfirmasi bersama tim backend dan pembimbing RS.

## 1. Persyaratan Deployment

- Node.js `22.22.0` dan npm (apabila melakukan build lokal) atau akses ke tab **Actions** repository GitHub untuk mengunduh build artifact.
- Koneksi ke server API backend sesuai nilai `VITE_API_BASE_URL` yang digunakan saat build.
- Web server statis lokal (misalnya `vite preview`, `npx serve`, atau Nginx lokal) yang mendukung **SPA fallback** ke `index.html`.
- Tidak menyertakan file `.env`, token, atau kredensial ke dalam paket `dist/`.

## 2. Proses Production Build

Dari root repository (setelah instalasi dan konfigurasi `.env`):

```bash
npm ci
npm run lint
npm run build
```

Perintah `npm run build` menjalankan validasi TypeScript (`tsc -b`) dan build Vite (`vite build`) ke dalam direktori `dist/`.

## 3. Memperoleh Build Artifact dari GitHub Actions

Workflow CD (`.github/workflows/cd.yml`) otomatis membangun dan mengunggah folder `dist/` setelah workflow **CI** berhasil pada branch `develop` atau `main`.

1. Buka repository `RSCH-Platform/Simple-Plan-FE` di GitHub.
2. Pilih tab **Actions** → workflow **CD**.
3. Klik run terbaru yang sesuai dengan branch/commit target.
4. Gulir ke bagian **Artifacts**.
5. Unduh artifact `simple-plan-fe-dist-develop` (atau `simple-plan-fe-dist-main`).
6. Ekstrak file `.zip` ke direktori pengujian lokal (mis. `deploy-local/dist/`).

## 4. Prosedur Deployment Lokal

### Opsi A — Menggunakan `npx serve` (dari hasil ekstrak artifact)

```bash
npx serve -s deploy-local/dist -l 4173
```

Flag `-s` mengaktifkan mode Single Page Application (SPA) sehingga semua route diarahkan ke `index.html`.

### Opsi B — Menggunakan `vite preview` (dari hasil build lokal)

```bash
npm run preview -- --port 4173
```

> `vite preview` ditujukan hanya untuk verifikasi hasil build secara lokal, bukan sebagai web server production.

## 5. Konfigurasi Web Server Lokal (Contoh Nginx SPA)

Apabila menggunakan Nginx lokal untuk menyajikan hasil ekstrak `dist/`, pastikan routing SPA mengarah ke `index.html`:

```nginx
server {
    listen 4173;
    server_name localhost;

    root /path/ke/deploy-local/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

## 6. Pemeriksaan Setelah Deployment

- [ ] Aplikasi dapat dibuka tanpa halaman blank maupun error di console browser.
- [ ] Navigasi antarhalaman dan refresh langsung pada sub-route (mis. `/login`, `/dashboard`, `/maintenance`, `/report`) tidak menghasilkan error `404`.
- [ ] Koneksi API ke backend berjalan normal (login, memuat daftar data, dan penyimpanan perubahan) apabila backend aktif.
- [ ] Tidak ada file `.env` atau kredensial di dalam folder `dist/`.
- [ ] Tampilan responsif desktop, tablet, dan mobile tetap sesuai.

## 7. Menghentikan dan Mengganti Versi Aplikasi Secara Lokal

1. Hentikan proses web server lokal yang sedang berjalan dengan `Ctrl + C` pada terminal.
2. Cadangkan folder versi sebelumnya jika diperlukan untuk rollback cepat (mis. ganti nama `dist` menjadi `dist-prev`).
3. Ekstrak artifact versi terbaru ke folder `dist/` (atau jalankan ulang `npm run build` pada commit terbaru).
4. Jalankan kembali web server lokal (`npx serve -s dist -l 4173` atau `npm run preview`).
5. Lakukan kembali pemeriksaan pada bagian **6. Pemeriksaan Setelah Deployment**.

## Referensi Internal

- [Panduan Instalasi](./INSTALLATION.md)
- [CI/CD Pipeline](./CI-CD.md)
- [Panduan Maintenance](./MAINTENANCE.md)
- [Konfigurasi Aplikasi](./CONFIGURATION.md)
- [Troubleshooting](./TROUBLESHOOTING.md)
- [Workflow CD](../.github/workflows/cd.yml)
