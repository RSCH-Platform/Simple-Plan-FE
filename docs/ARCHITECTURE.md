# Frontend Architecture

Dokumen ini menjelaskan arsitektur frontend Simple Plan RS Citra Husada, meliputi organisasi source code, routing, layout, autentikasi, hak akses, komunikasi API, serta pengelolaan state. Konfigurasi infrastruktur dan deployment production berada di luar cakupan dokumen ini.

Dokumentasi menggambarkan struktur frontend dan mekanisme aplikasi. Detail konfigurasi tooling dan environment tersedia pada [Frontend Configuration](./CONFIGURATION.md).

## 1. Gambaran arsitektur

Frontend merupakan Single Page Application (SPA) berbasis React dan TypeScript dengan Vite sebagai build tool. Source code menggunakan pendekatan feature-based architecture: kode yang berhubungan dengan satu fitur dikelompokkan dalam direktori fitur, sedangkan komponen yang digunakan bersama ditempatkan pada direktori umum.

```mermaid
flowchart TD
    U[Pengguna / Browser] --> R[React SPA]
    R --> A[AppRoutes]
    A --> L[LoginPage]
    A --> P[ProtectedRoute]
    P --> M[MainLayout]
    M --> F[Feature Pages]
    M --> N[Notification Service]
    F --> C[Feature Components dan Shared UI]
    F --> S[Feature Services]
    L --> LS[Auth Login Service]
    S --> B[Backend API]
    LS --> B
    N --> B
    R --> AC[AuthContext]
    AC --> AS[Auth Storage]
    AS --> ST[Browser Local Storage]
```

Diagram menunjukkan pembagian tanggung jawab secara konseptual, bukan hubungan import setiap file. Tidak semua service telah diperiksa secara individual.

## 2. Struktur direktori

```text
Simple-Plan-FE/
├── .github/workflows/
├── .husky/
├── docs/
├── public/
├── src/
│   ├── assets/
│   ├── components/
│   ├── config/
│   ├── features/
│   ├── layouts/
│   ├── lib/
│   ├── pages/
│   ├── types/
│   ├── utils/
│   ├── App.css
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── package.json
├── package-lock.json
└── vite.config.ts
```

| Direktori            | Tanggung jawab                                       |
| -------------------- | ---------------------------------------------------- |
| `.github/workflows/` | Workflow otomatis GitHub Actions                     |
| `.husky/`            | Git hooks untuk pemeriksaan sebelum commit           |
| `docs/`              | Dokumentasi teknis dan keputusan arsitektur          |
| `public/`            | Aset statis yang diakses melalui URL aplikasi        |
| `src/assets/`        | Aset yang dapat diimpor oleh source code             |
| `src/components/`    | Komponen bersama, navigasi, UI dan route guard       |
| `src/config/`        | Konfigurasi aplikasi, termasuk base URL API          |
| `src/features/`      | Implementasi masing-masing fitur bisnis              |
| `src/layouts/`       | Kerangka tampilan aplikasi                           |
| `src/lib/`           | Fungsi dan utility lintas fitur, termasuk `apiFetch` |
| `src/pages/`         | Halaman umum di luar kelompok fitur                  |
| `src/types/`         | Definisi tipe yang digunakan bersama                 |
| `src/utils/`         | Utility umum, event maintenance dan judul halaman    |

`main.tsx` merupakan entry point aplikasi. `App.tsx` mengatur routing dan komponen global. Alias `@/` mengarah ke `src/` dan digunakan untuk mempermudah import.

## 3. Organisasi fitur

| Direktori dalam `src/features/` | Tanggung jawab                                                        |
| ------------------------------- | --------------------------------------------------------------------- |
| `auth-login/`                   | Login, konteks autentikasi, penyimpanan sesi                          |
| `dashboard/`                    | Dashboard dan ringkasan berdasarkan role                              |
| `master-data/users/`            | Daftar dan detail pengguna serta komponen pengelolaan user            |
| `helpdesk-create/`              | Pembuatan tiket, scan barcode, detail inventaris terkait              |
| `helpdesk-list-detail/`         | Daftar, detail, klasifikasi dan penanganan tiket                      |
| `inventaris/`                   | Daftar dan detail inventaris TIK dan Sarpras                          |
| `inventory-create-change/`      | Form tambah dan ubah inventaris                                       |
| `notification/`                 | Notifikasi, drawer, halaman mobile, dan event notifikasi              |
| `maintenance/`                  | Jadwal, detail, perubahan dan pencatatan hasil maintenance            |
| `back-up-data/`                 | Backup data, jadwal backup dan histori pemulihan                      |
| `design-graphic/`               | Request saya, pembuatan request, pengelolaan request dan tugas desain |
| `grapic-design-detail/`         | Detail request desain, penugasan, draft, revisi dan approval          |
| `report/`                       | Laporan, filter, visualisasi dan opsi unduh                           |

Nama `grapic-design-detail` mengikuti ejaan direktori aktual. Dokumen ini tidak mengubah nama folder atau import.

### 3.1 Struktur internal fitur

```text
features/<nama-fitur>/
├── components/
├── pages/
├── services/
├── types/
├── hooks/       (jika diperlukan)
├── constants/   (jika diperlukan)
├── context/     (jika diperlukan)
├── data/        (jika diperlukan)
└── utils/       (jika diperlukan)
```

Struktur tersebut merupakan pola yang terlihat pada repository; tidak semua fitur memiliki seluruh subdirektori.

| Bagian        | Fungsi                                                   |
| ------------- | -------------------------------------------------------- |
| `pages/`      | Halaman yang dihubungkan dengan route                    |
| `components/` | Komponen antarmuka khusus fitur                          |
| `services/`   | Komunikasi API atau pengolahan data khusus fitur         |
| `types/`      | Tipe data, interface, request dan response terkait fitur |
| `hooks/`      | Logika React yang dipisahkan menjadi custom hook         |
| `constants/`  | Opsi atau nilai tetap terkait fitur                      |
| `context/`    | State bersama dalam cakupan fitur atau provider          |
| `data/`       | Data pendukung atau mock data                            |
| `utils/`      | Fungsi pendukung fitur                                   |

Sebagai contoh, `inventory-create-change` memiliki `CreateInventoryPage.tsx`, `EditInventoryPage.tsx`, `InventoryForm.tsx`, `inventoryService.ts` dan `inventory.types.ts`. Pembagian ini memisahkan tampilan halaman, komponen formulir, komunikasi data dan definisi tipe.

## 4. Komponen bersama

| Direktori                    | Contoh                                                                     | Fungsi                                      |
| ---------------------------- | -------------------------------------------------------------------------- | ------------------------------------------- |
| `components/auth/`           | `ProtectedRoute.tsx`                                                       | Pemeriksaan sesi dan role pada route        |
| `components/common/`         | `GlobalMaintenanceModal.tsx`                                               | Komponen global terkait pemeliharaan sistem |
| `components/layout/`         | `MobileHeader`, `NavbarHeader`, `MobileSidebar`, `Breadcrumb`, `BottomNav` | Elemen kerangka dan navigasi                |
| `components/Sidebar/`        | `Sidebar`, `DashboardTab`, `HelpdeskTab`, `LaporanTab`                     | Menu navigasi modular                       |
| `components/BaseTable/`      | `BaseTable`                                                                | Komponen tabel bersama                      |
| `components/Tabs/`           | `Tabs`                                                                     | Navigasi tab                                |
| `components/ui/`             | `Button`, `Input`, `Badge`, `Select`, `Toast`, `EmptyState`                | Komponen UI umum                            |
| `components/ui/ui-template/` | `Modal`, `Table`, `Pagination`, `FileUploader`, `ToastContext`             | Komponen dan template UI pendukung          |

Keberadaan komponen pada struktur folder tidak selalu berarti komponen digunakan pada setiap halaman. Sebelum membuat komponen baru, periksa komponen bersama yang sudah tersedia. Komponen khusus satu fitur sebaiknya tetap berada pada direktori fitur tersebut.

## 5. Entry point dan application shell

`src/main.tsx` melakukan rendering melalui `createRoot` dengan susunan berikut:

```mermaid
flowchart TD
    A[createRoot] --> B[StrictMode]
    B --> C[BrowserRouter]
    C --> D[AuthProvider]
    D --> E[ToastProvider]
    E --> F[NavigationToast]
    E --> G[App]
    G --> H[AppRoutes]
    G --> I[GlobalMaintenanceModal]
    H --> J[LoginPage]
    H --> K[ProtectedRoute]
    K --> L[MainLayout]
    L --> M[Feature Pages]
```

- `BrowserRouter` menyediakan navigasi berbasis URL.
- `AuthProvider` menyediakan user, token dan fungsi login/logout.
- `ToastProvider` dan `NavigationToast` ditempatkan pada level aplikasi.
- `AppRoutes` memisahkan halaman login dari halaman yang membutuhkan sesi.
- `GlobalMaintenanceModal` dirender di tingkat `App`, di luar `AppRoutes`.
- `getPageTitle` digunakan ketika pathname berubah untuk memperbarui `document.title`.

### 5.1 Responsive layout

`MainLayout.tsx` membungkus halaman terproteksi dan menyediakan area konten, navigasi, breadcrumb, tema, serta notifikasi.

| Kondisi                    | Implementasi                                         |
| -------------------------- | ---------------------------------------------------- |
| Desktop (`lg` ke atas)     | `Sidebar` dan `NavbarHeader`                         |
| Di bawah `lg`              | `MobileHeader` dan `MobileSidebar` yang dapat dibuka |
| Notifikasi mulai 768 px    | `NotificationDrawer`                                 |
| Notifikasi di bawah 768 px | Halaman `/notification`                              |

Breakpoint layout (`lg`) dan breakpoint notifikasi (768 px) berbeda. Ketika halaman notifikasi dibuka pada desktop/tablet, `ResponsiveNotificationRoute` mengarahkan pengguna kembali ke path sebelumnya yang valid atau `/`.

Breadcrumb ditentukan berdasarkan pathname, role dan pada beberapa fitur query parameter, misalnya `tab` dan `restoreId` pada backup. Breadcrumb custom dapat diberikan melalui props layout.

## 6. Routing

Routing didefinisikan pada `src/App.tsx` menggunakan React Router. `/login` ditangani tanpa `MainLayout`, sedangkan route lainnya berada di dalam `ProtectedRoute` dan `MainLayout`.

### 6.1 Daftar route

| Modul              | Path                              | Halaman / perilaku                         |
| ------------------ | --------------------------------- | ------------------------------------------ |
| Autentikasi        | `/login`                          | `LoginPage`                                |
| Dashboard          | `/`                               | `DashboardPage`                            |
| Dashboard          | `/dashboard`                      | Redirect ke `/`                            |
| Helpdesk           | `/helpdesk`                       | `RoleAwareHelpdeskList`                    |
| Helpdesk           | `/helpdesk/tik`                   | `RoleAwareHelpdeskList`                    |
| Helpdesk           | `/helpdesk/sarpras`               | `RoleAwareHelpdeskList`                    |
| Helpdesk           | `/helpdesk/tik/:ticketId`         | `HelpdeskDetailPage`                       |
| Helpdesk           | `/helpdesk/sarpras/:ticketId`     | `HelpdeskDetailPage`                       |
| Helpdesk           | `/helpdesk/create`                | `HelpdeskCreateTicketPage`                 |
| Helpdesk           | `/scan`                           | `ScanBarcodePage`                          |
| Helpdesk           | `/helpdesk/inventory-detail`      | `HelpdeskInventoryDetailPage`              |
| Master data        | `/master-data`                    | Redirect ke `/master-data/users`           |
| Master data        | `/master-data/users`              | `UserListPage`                             |
| Master data        | `/master-data/users/:userId`      | `UserDetailPage`                           |
| Inventaris TIK     | `/inventory/tik`                  | `InventarisTikListPage`                    |
| Inventaris TIK     | `/inventory/tik/:id`              | `InventarisTikDetailPage`                  |
| Inventaris TIK     | `/inventory/tik/create`           | `CreateInventoryPage`, tipe `tik`          |
| Inventaris TIK     | `/inventory/tik/:id/edit`         | `EditInventoryPage`, tipe `tik`            |
| Inventaris Sarpras | `/inventory/sarpras`              | `InventarisSarprasListPage`                |
| Inventaris Sarpras | `/inventory/sarpras/:id`          | `InventarisSarprasDetailPage`              |
| Inventaris Sarpras | `/inventory/sarpras/create`       | `CreateInventoryPage`, tipe `sarpras`      |
| Inventaris Sarpras | `/inventory/sarpras/:id/edit`     | `EditInventoryPage`, tipe `sarpras`        |
| Notifikasi         | `/notification`                   | `ResponsiveNotificationRoute`              |
| Backup             | `/back-up-data`                   | `BackupDataPage`                           |
| Maintenance        | `/maintenance`                    | `DaftarMaintenancePage`                    |
| Maintenance        | `/maintenance/create`             | `TambahJadwalMaintenancePage`              |
| Maintenance        | `/maintenance/:id/edit`           | `UbahJadwalMaintenancePage`                |
| Maintenance        | `/maintenance/:id`                | `DetailJadwalMaintenancePage`              |
| Maintenance        | `/maintenance/:id/catat-hasil`    | `CatatHasilMaintenancePage`                |
| Desain grafis      | `/design-graphic`                 | Redirect ke `/design-graphic/my-requests`  |
| Desain grafis      | `/design-graphic/my-requests`     | `RequestSayaPage`                          |
| Desain grafis      | `/design-graphic/create`          | `BuatRequestDesainPage`                    |
| Desain grafis      | `/design-graphic/manage-requests` | `KelolaRequestPage`                        |
| Desain grafis      | `/design-graphic/assigned-tasks`  | `TugasDesainPage`                          |
| Desain grafis      | `/design-graphic/:designId`       | `GraphicDesignDetailPage`                  |
| Desain grafis      | `/graphic-design/:designId`       | Route alternatif `GraphicDesignDetailPage` |
| Laporan            | `/report`                         | `ReportPage`                               |
| Akses ditolak      | `/unauthorized`                   | `UnauthorizedPage`                         |
| Fallback           | `*`                               | Redirect ke `/dashboard`, kemudian `/`     |

### 6.2 Routing helpdesk berdasarkan role

Ketika pathname adalah `/helpdesk`, `RoleAwareHelpdeskList` melakukan redirect berikut:

| Role                  | Tujuan                                               |
| --------------------- | ---------------------------------------------------- |
| `super-admin`         | `/helpdesk/tik`                                      |
| `petugas-tik`         | `/helpdesk/tik`                                      |
| `petugas-sarpras`     | `/helpdesk/sarpras`                                  |
| `koordinator-sarpras` | `/helpdesk/sarpras`                                  |
| Role lainnya          | Menampilkan `HelpdeskListPage` tanpa redirect khusus |

Query string dipertahankan pada redirect. Mekanisme ini mengarahkan tampilan awal, bukan menggantikan pemeriksaan izin akses.

## 7. Autentikasi dan manajemen sesi

### 7.1 Login

`authLoginApi.ts` mengirim request `POST /api/v1/auth/login` dengan body JSON yang berisi `nip` dan `password`. Service menggunakan native `fetch`, memeriksa status HTTP dan memastikan response sukses memiliki `token` dan `user`.

```mermaid
sequenceDiagram
    actor U as Pengguna
    participant UI as LoginPage
    participant S as Auth Login API
    participant B as Backend
    participant C as AuthContext
    participant L as Auth Storage
    U->>UI: Memasukkan NIP dan password
    UI->>S: Request login
    S->>B: POST /api/v1/auth/login
    B-->>S: HTTP response
    alt Response berhasil dan token serta user tersedia
        S-->>UI: LoginResponse
        Note over UI,C: Mekanisme penyimpanan setelah login
        UI->>C: login(token, user)
        C->>L: saveAuth(token, user)
        L-->>C: Notifikasi perubahan sesi
        C-->>UI: State autentikasi diperbarui
    else Response gagal atau tidak valid
        S-->>UI: Error status dan pesan
    end
```

Diagram menggambarkan hubungan service login dan fungsi penyimpanan sesi yang tersedia. Detail handler dan redirect setelah login pada `LoginPage.tsx` tidak termasuk source code yang diperiksa.

### 7.2 Penyimpanan sesi

`authStorage.ts` menyimpan sesi pada browser Local Storage.

| Key                 | Isi                             |
| ------------------- | ------------------------------- |
| `simple-plan-token` | Token autentikasi               |
| `simple-plan-user`  | Data pengguna dalam bentuk JSON |

`AuthProvider` membaca sesi tersimpan ketika inisialisasi. User dan token harus tersedia agar state sesi dianggap lengkap. `getUser()` menghapus data user yang tidak dapat di-parse sebagai JSON. `isLoading` pada implementasi saat ini bernilai `false`.

Fungsi `subscribeAuthChanges` memungkinkan `AuthProvider` mengikuti perubahan sesi yang dipicu melalui `saveAuth` dan `clearAuth`. `authRevision` bertambah ketika perubahan sesi diberitahukan, sehingga response lama tidak langsung menghapus sesi baru. Mekanisme listener ini berada dalam instance aplikasi; sinkronisasi antar-tab tidak ditunjukkan oleh kode yang diperiksa.

### 7.3 Logout

Sidebar memanggil `logout()` dari AuthContext, menutup menu apabila callback tersedia, kemudian melakukan navigasi ke `/login` dengan opsi `replace`. `logout()` menghapus token dan user melalui `clearAuth()` dan mengosongkan state autentikasi. Pemanggilan endpoint logout atau pencabutan token di backend tidak terlihat dalam alur Sidebar yang diperiksa.

### 7.4 Protected route

```mermaid
flowchart TD
    A[Akses route terproteksi] --> B{isLoading?}
    B -->|Ya| C[Memuat sesi]
    B -->|Tidak| D{Token dan user tersedia?}
    D -->|Tidak| E[Redirect ke login]
    D -->|Ya| F{allowedRoles diberikan?}
    F -->|Tidak| G[Render children atau Outlet]
    F -->|Ya| H{Role sesuai?}
    H -->|Ya| G
    H -->|Tidak| I[Redirect ke unauthorized]
```

Ketika sesi tidak tersedia, lokasi sebelumnya disertakan pada state navigasi menuju `/login`. Pemeriksaan keberadaan token di frontend bukan validasi keaslian atau masa berlaku token oleh backend.

## 8. Role-based access control

Tipe `Role` pada `src/types/auth.ts` mendefinisikan enam nilai: `super-admin`, `koordinator-sarpras`, `petugas-tik`, `petugas-sarpras`, `user`, dan `management`.

### 8.1 Pembatasan yang eksplisit pada routing

| Route / kelompok route                    | Super Admin | Koordinator Sarpras | Petugas TIK | Petugas Sarpras | User  | Management |
| ----------------------------------------- | ----------- | ------------------- | ----------- | --------------- | ----- | ---------- |
| Master data                               | Ya          | Tidak               | Tidak       | Tidak           | Tidak | Tidak      |
| Backup                                    | Ya          | Tidak               | Tidak       | Tidak           | Tidak | Tidak      |
| Maintenance (daftar, detail, catat hasil) | Ya          | Ya                  | Ya          | Ya              | Tidak | Ya         |
| Maintenance (tambah dan ubah jadwal)      | Ya          | Ya                  | Tidak       | Tidak           | Tidak | Tidak      |
| Laporan                                   | Ya          | Ya                  | Tidak       | Tidak           | Tidak | Ya         |

Tabel hanya menggambarkan izin pada level routing. Izin untuk melakukan aksi, mengakses data tertentu atau mencatat hasil maintenance dapat memiliki pembatasan tambahan pada halaman dan backend.

| Konstanta             | Isi                                                                                  |
| --------------------- | ------------------------------------------------------------------------------------ |
| `MASTER_DATA_ROLES`   | `super-admin`                                                                        |
| `BACKUP_ROLES`        | `super-admin`                                                                        |
| `MAINTENANCE_ROLES`   | `super-admin`, `koordinator-sarpras`, `petugas-tik`, `petugas-sarpras`, `management` |
| `REPORT_ROLES`        | `super-admin`, `koordinator-sarpras`, `management`                                   |
| `DESIGN_REPORT_ROLES` | `super-admin`, `management`                                                          |

`DESIGN_REPORT_ROLES` dideklarasikan pada tipe autentikasi, tetapi penerapannya tidak terlihat pada route desain grafis di `App.tsx`.

Route dashboard, helpdesk, inventaris, notifikasi dan desain grafis berada di bawah pemeriksaan sesi umum tanpa `allowedRoles` tambahan yang eksplisit pada `App.tsx`. Hal tersebut tidak membuktikan bahwa setiap role memiliki hak akses bisnis yang sama. Detail pemeriksaan di halaman, tab dan endpoint perlu diperiksa secara terpisah.

### 8.2 Navigasi berdasarkan role

`Sidebar` merender komponen tab per modul. Menu laporan secara eksplisit menggunakan `REPORT_ROLES`. Detail pembatasan menu pada komponen tab lainnya belum diperiksa. Sidebar dan breadcrumb menggunakan label tampilan untuk role, termasuk `management` dan `manajemen`; tipe `Role` hanya mencantumkan `management`. Konsistensi nilai role dari backend perlu dijaga karena `ProtectedRoute` menggunakan pencocokan string langsung.

Pembatasan tampilan dan route membantu pengalaman pengguna, tetapi tidak menjadi batas keamanan utama. Backend tetap bertanggung jawab memvalidasi autentikasi, role dan izin setiap request.

## 9. Komunikasi frontend dan backend

### 9.1 Konfigurasi API

`src/config/api.ts` mendefinisikan `API_BASE_URL` sebagai `/api/v1`. `BACKEND_URL` diturunkan dari `VITE_API_BASE_URL` dengan menghapus trailing slash dan suffix `/api/v1`. Variable `VITE_API_BASE_URL` harus tersedia ketika build karena kode memanggil `.replace()` tanpa fallback.

Pada development, Vite meneruskan request `/api` dan `/storage` ke `BACKEND_BASE_URL` sesuai konfigurasi proxy. Production build tidak membawa development proxy Vite sebagai reverse proxy production. Tim backend perlu memastikan routing `/api` dan `/storage` serta fallback SPA tersedia sesuai kebutuhan aplikasi.

```mermaid
flowchart LR
    P[Feature Page] --> S[Feature Service]
    S --> F[fetch atau apiFetch]
    F --> R[Request API]
    R --> B[Backend API]
    B --> R
    R --> F
    F --> S
    S --> P
```

Diagram merupakan pola umum; penggunaan `apiFetch` pada seluruh service tidak dikonfirmasi. Service login yang diperiksa menggunakan `fetch` langsung.

### 9.2 Global API fetch

`src/lib/apiFetch.ts` merupakan wrapper untuk native `fetch`. Sebelum mengirim request, fungsi mengambil token dan revisi sesi, serta membaca header request untuk pemeriksaan response.

| Status                    | Perilaku wrapper                                                                                                       |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `503 Service Unavailable` | Memanggil `dispatchSystemUnavailable()` dan mengembalikan response                                                     |
| `401 Unauthorized`        | Menghapus sesi hanya jika token ada, header Authorization cocok, token aktif masih sama, dan revisi sesi tidak berubah |
| Status lainnya            | Mengembalikan response kepada pemanggil                                                                                |

Wrapper tidak otomatis menambahkan header Authorization pada request. Header harus disediakan oleh pemanggil jika diperlukan. Wrapper juga tidak melakukan parsing JSON atau melempar error untuk setiap status HTTP secara otomatis.

Service login menangani HTTP 503 dengan pesan pemeliharaan, HTTP 401 dengan pesan kredensial tidak valid sebagai fallback, serta response yang tidak memiliki token atau user.

## 10. Pengelolaan state dan notifikasi

| Jenis state          | Implementasi yang terlihat                                             |
| -------------------- | ---------------------------------------------------------------------- |
| Sesi autentikasi     | React Context, `useState`, `authStorage`                               |
| State layout         | `useState` untuk drawer, sidebar, tema, jumlah notifikasi belum dibaca |
| Tema                 | Key `theme` pada Local Storage dan class `dark` pada root HTML         |
| Referensi notifikasi | `useRef` untuk ID yang sudah diketahui dan objek audio                 |
| Navigasi             | React Router, pathname, query parameter, navigation state              |

`MainLayout` mengambil notifikasi ketika effect pertama dijalankan dan melakukan polling setiap 30.000 ms saat halaman terlihat dan browser online. Pengambilan ulang juga dipicu oleh event perubahan notifikasi, halaman kembali terlihat, dan koneksi online. Flag `isFetching` mencegah request polling yang tumpang tindih dalam effect tersebut.

Jumlah notifikasi belum dibaca diperbarui dari `response.unread_count`. ID notifikasi awal disimpan tanpa memutar audio. Pada pengambilan berikutnya, notifikasi baru yang belum dibaca dapat memicu audio `/sounds/notification.mp3`. Browser dapat memblokir audio; kegagalan diproses dengan warning pada console. Interval dan event listener dibersihkan ketika effect dilepas.

Mekanisme yang terlihat adalah polling, bukan WebSocket atau server-sent events. Detail endpoint notifikasi dan mekanisme state masing-masing halaman belum diperiksa.

## 11. Panduan pengembangan dan integrasi

- Tempatkan halaman dan logika khusus modul di direktori `features/` yang relevan.
- Gunakan kembali komponen bersama sebelum menambahkan komponen baru.
- Pisahkan tipe data, komunikasi API dan tampilan sesuai pola fitur yang ada.
- Tambahkan route melalui `App.tsx` dan verifikasi kebutuhan pembatasan role, menu serta breadcrumb.
- Pastikan hak akses bisnis tetap diverifikasi oleh backend, bukan hanya melalui penyembunyian menu.
- Gunakan `.env.example` sebagai acuan environment dan jangan menyimpan secret pada variable frontend.
- Jalankan `npm run lint` dan `npm run build` sebelum Pull Request.
- Ikuti [Panduan Kontribusi](../CONTRIBUTING.md) dan keputusan [Git Workflow](./decisions/001-git-workflow.md) serta [Coding Convention](./decisions/002-coding-convention.md).

## 12. Pertimbangan integrasi dan pemeliharaan

| Temuan                                                  | Tindak lanjut                                                                                                               |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `VITE_API_BASE_URL` diperlukan oleh `api.ts`            | Pastikan tersedia pada CI/build artifact dan build production; uji aplikasi di browser, bukan hanya keberhasilan build      |
| BrowserRouter menggunakan path aplikasi                 | Koordinasikan fallback `index.html` untuk route frontend pada server production tanpa mengganggu endpoint API/storage       |
| Role `management` dan label alternatif `manajemen`      | Pastikan nilai role aktual dari API sesuai tipe dan route guard                                                             |
| Beberapa modul tanpa role guard tambahan pada `App.tsx` | Verifikasi pembatasan pada halaman, menu dan backend saat pengujian hak akses                                               |
| Token disimpan pada Local Storage                       | Hindari kebocoran token melalui log dan script yang tidak terpercaya; evaluasi risiko XSS dan strategi sesi bersama backend |
| `apiFetch` tidak otomatis memasang Authorization        | Pastikan service terkait menyediakan header sesuai kontrak API                                                              |
| Terdapat mock data pada beberapa direktori              | Keberadaan file tidak membuktikan penggunaannya pada runtime; periksa halaman/service terkait jika diperlukan               |

Cakupan dokumen adalah arsitektur frontend, bukan audit keamanan atau spesifikasi lengkap endpoint dan otorisasi backend. Verifikasi perubahan terhadap source code dan kontrak API yang berlaku.
