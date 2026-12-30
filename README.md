# VEHIX Backend API

REST API backend untuk platform **VEHIX** — marketplace kendaraan bekas yang mencakup autentikasi JWT, pengelolaan profil dan alamat, analisis visual kendaraan berbasis Google Gemini, estimasi harga referensi pasar beserta riwayatnya, manajemen listing, favorit, percakapan realtime berbasis Socket.IO, negosiasi DealHarga, transaksi online (simulasi pembayaran), pengecekan jarak COD melalui OSRM dengan fallback Haversine, serta chatbot Asisten VEHIX.

## Tautan Penting
- **Swagger UI:** (https://0259-api-vehix.vercel.app/api-docs/)
- **Web Chatbot :(https://0259-api-vehix.vercel.app/chatbot)

## Pemenuhan Ketentuan Proyek

| Area | Status di Repositori | Keterangan |
|---|---|---|
| Autentikasi & Keamanan | Terimplementasi & Diuji | JWT Access/Refresh Token (SHA-256 hashed + rotation), bcrypt, Helmet, CORS, Rate Limit |
| Manajemen Pengguna & Alamat | Terimplementasi & Diuji | Profil pengguna, CRUD alamat, pencarian, koordinat, dan alamat utama transaksional |
| Kendaraan & Gambar | Terimplementasi & Diuji | CRUD kendaraan, upload/hapus foto via Multer & Cloudinary (JPEG/PNG/WebP maks 5MB) |
| Analisis AI & Estimasi Harga | Terimplementasi & Diuji | Google Gemini (`@google/genai`), `AnalysisDraft` provenance, CRUDS riwayat estimasi |
| Marketplace & Listing | Terimplementasi & Diuji | Pencarian, filter kombinasi, sort, pagination, status listing, manajemen foto listing |
| Favorit | Terimplementasi & Diuji | Tambah, daftar, cari, hapus favorit per akun (unik per `userId` & `vehicleId`) |
| Chat & Realtime | Terimplementasi & Diuji | REST API percakapan + Socket.IO (JWT auth, room guard, typing indicator, event pesan) |
| DealHarga (Negosiasi) | Terimplementasi & Diuji | Offer penjual, edit/batal sebelum diterima, terima/tolak pembeli, riwayat, metadata card di chat |
| Transaksi Online & COD | Terimplementasi & Diuji | Checkout dari offer `accepted`, idempotency, simulasi pembayaran, cek jarak COD via OSRM/Haversine |
| Chatbot Asisten VEHIX | Terimplementasi | Endpoint REST `/api/chatbot` + tampilan web statis di `/chatbot` dengan guardrail topik |
| Dokumentasi API | Terimplementasi | Swagger/OpenAPI 3.0 (45 path terverifikasi) |
| Pengujian Otomatis | Lulus | 12 test suites, 91 tests lulus (`npm test -- --runInBand`) |

## Teknologi yang Digunakan

- **Runtime & Framework:** Node.js (CommonJS), Express.js 5
- **Database & ORM:** PostgreSQL, Sequelize 6, `sequelize-cli`
- **Keamanan & Autentikasi:** JWT (`jsonwebtoken`), `bcrypt`, `helmet`, `cors`, `express-rate-limit`, `express-validator`
- **Media & Upload:** Multer (`memoryStorage`), Cloudinary
- **AI:** Google Gemini (`@google/genai`)
- **Realtime:** Socket.IO
- **Jarak & Peta:** OSRM (`router.project-osrm.org`) dengan fallback Haversine *(catatan: `leaflet` tercantum di `package.json` namun tidak digunakan oleh backend)*
- **Dokumentasi:** `swagger-jsdoc`, `swagger-ui-express`
- **Pengujian:** Jest 30, Supertest 7, `socket.io-client`

## Arsitektur dan Struktur Folder

Pola arsitektur yang digunakan: `routes -> controllers -> services -> models/database` dilengkapi `validators`, `middlewares`, dan `utils`.

```text
VEHIXBackend/
├── migrations/          # 16 file migration Sequelize
├── public/
│   └── chatbot/         # Tampilan web statis chatbot (index.html, styles.css, app.js)
├── src/
│   ├── config/          # cloudinary.js, database.js, socket.js, swagger.js
│   ├── controllers/     # 16 controller REST API
│   ├── middlewares/     # auth.middleware.js, error.middleware.js, upload.middleware.js
│   ├── models/          # 19 model Sequelize + index.js
│   ├── routes/          # 14 file route Express + anotasi Swagger
│   ├── services/        # 16 service logika bisnis & integrasi
│   ├── utils/           # pagination.js
│   ├── validators/      # 10 validator express-validator
│   ├── app.js           # Konfigurasi Express, middleware, dan mounting routes
│   └── server.js        # Entry point HTTP server & Socket.IO
├── tests/               # 12 file test Jest + Supertest
├── .env.example         # Template variabel environment (tanpa kredensial)
├── .gitignore
├── .sequelizerc
├── package.json
└── README.md
```

## Use Case Diagram

• Use Case Diagram Authentication & User Management
<img width="1112" height="704" alt="image" src="https://github.com/user-attachments/assets/d75b77a2-31c8-411f-bd48-37db67f51bb9" />

• Use Case Diagram AI Estimation & History
<img width="1038" height="1062" alt="image" src="https://github.com/user-attachments/assets/1d6c5605-3e68-4e29-b729-420f388fab6a" />

• Use Case Diagram Marketplace, Listing & Favorite
<img width="982" height="1124" alt="image" src="https://github.com/user-attachments/assets/29222851-25c0-4b1f-b464-e22ec41553d2" />

• Use Case Diagram Chat, Negotiation & DealHarga
<img width="668" height="1010" alt="image" src="https://github.com/user-attachments/assets/b43b9323-6c69-419d-b2b1-b48a99c758f1" />

• Use Case Diagram Online Transaction & Address
<img width="1080" height="796" alt="image" src="https://github.com/user-attachments/assets/4d2ca21c-7b74-471a-9c73-65be7a6956af" />

• Use Case Diagram COD Transaction
<img width="1090" height="498" alt="image" src="https://github.com/user-attachments/assets/76a5f1d3-1925-4061-b01b-e88f8f2fafd4" />



### Entity Relationship Diagram (ERD)
<img width="1592" height="874" alt="image" src="https://github.com/user-attachments/assets/e26ac843-ad91-46b0-a7fa-fb18df7f51e7" />


## Daftar Endpoint

Daftar berikut disusun berdasarkan konfigurasi route aktual di `src/app.js`, `src/routes/*.js`, dan spesifikasi Swagger (`45` path OpenAPI).

### Umum & Dokumentasi

| Method | Endpoint | Auth | Keterangan |
|---|---|---|---|
| GET | `/` | Publik | Status API berjalan |
| GET | `/health` | Publik | Health check beserta timestamp |
| GET | `/api-docs` | Publik | Swagger UI |
| GET | `/chatbot` | Publik | Antarmuka web chatbot statis |

### Autentikasi & Pengguna (`/api/auth`, `/api/users`)

| Method | Endpoint | Auth | Keterangan |
|---|---|---|---|
| POST | `/api/auth/register` | Publik | Registrasi pengguna baru |
| POST | `/api/auth/login` | Publik | Login dan penerbitan JWT access/refresh token |
| GET | `/api/auth/me` | JWT | Data pengguna aktif |
| POST | `/api/auth/refresh` | Publik | Rotasi refresh token |
| POST | `/api/auth/logout` | Publik | Invalidasi refresh token |
| GET | `/api/users/profile` | JWT | Lihat profil pengguna |
| PUT | `/api/users/profile` | JWT | Perbarui profil pengguna |

### Kendaraan, Gambar, Analisis AI & Estimasi

| Method | Endpoint | Auth | Keterangan |
|---|---|---|---|
| POST | `/api/vehicles` | JWT | Tambah kendaraan |
| GET | `/api/vehicles` | JWT | Daftar kendaraan milik pengguna |
| GET | `/api/vehicles/:id` | JWT | Detail kendaraan |
| PUT | `/api/vehicles/:id` | JWT | Perbarui kendaraan |
| DELETE | `/api/vehicles/:id` | JWT | Hapus kendaraan |
| POST | `/api/vehicle-images/:vehicleId` | JWT | Upload foto kendaraan ke Cloudinary |
| GET | `/api/vehicle-images/:vehicleId` | JWT | Daftar foto kendaraan |
| DELETE | `/api/vehicle-images/:imageId` | JWT | Hapus foto kendaraan |
| POST | `/api/vehicle-analysis/:vehicleId/analyze` | JWT | Analisis foto & data kendaraan via Gemini |
| POST | `/api/vehicle-analysis/:vehicleId/estimations` | JWT | Simpan hasil estimasi setelah tinjauan/koreksi |
| POST | `/api/vehicle-estimations` | JWT | Simpan riwayat estimasi harga |
| GET | `/api/vehicle-estimations` | JWT | Daftar & pencarian riwayat estimasi |
| GET | `/api/vehicle-estimations/:id` | JWT | Detail riwayat estimasi |
| PUT | `/api/vehicle-estimations/:id` | JWT | Edit informasi/catatan estimasi |
| DELETE | `/api/vehicle-estimations/:id` | JWT | Hapus riwayat estimasi |

### Marketplace, Listing, Favorit & Alamat

| Method | Endpoint | Auth | Keterangan |
|---|---|---|---|
| GET | `/api/marketplace` | Publik | Daftar kendaraan aktif (search, filter, sort, pagination) |
| GET | `/api/marketplace/:id` | Publik | Detail kendaraan aktif |
| POST | `/api/listings` | JWT | Buat listing kendaraan |
| GET | `/api/listings` | JWT | Daftar & cari listing milik penjual |
| GET | `/api/listings/:id` | JWT | Detail listing milik penjual |
| PUT | `/api/listings/:id` | JWT | Edit listing |
| PATCH | `/api/listings/:id/status` | JWT | Ubah status listing (`active`, `inactive`, `sold`) |
| DELETE | `/api/listings/:id` | JWT | Hapus listing & bersihkan aset Cloudinary |
| POST | `/api/listings/:listingId/images` | JWT | Upload banyak foto listing |
| GET | `/api/listings/:listingId/images` | JWT | Daftar foto listing |
| DELETE | `/api/listings/images/:imageId` | JWT | Hapus satu foto listing |
| POST | `/api/favorites` | JWT | Tambah kendaraan ke favorit |
| GET | `/api/favorites` | JWT | Daftar & cari favorit |
| DELETE | `/api/favorites/:id` | JWT | Hapus favorit |
| POST | `/api/addresses` | JWT | Tambah alamat pengguna |
| GET | `/api/addresses` | JWT | Daftar & cari alamat |
| GET | `/api/addresses/:id` | JWT | Detail alamat |
| PUT | `/api/addresses/:id` | JWT | Edit alamat |
| PATCH | `/api/addresses/:id/default` | JWT | Tetapkan alamat utama |
| DELETE | `/api/addresses/:id` | JWT | Hapus alamat |

### Chat, DealHarga, Transaksi, Maps & Chatbot

| Method | Endpoint | Auth | Keterangan |
|---|---|---|---|
| POST | `/api/conversations` | JWT | Mulai/buka kembali percakapan dengan penjual |
| GET | `/api/conversations` | JWT | Daftar & cari percakapan pengguna |
| GET | `/api/conversations/:id` | JWT | Detail percakapan |
| DELETE | `/api/conversations/:id` | JWT | Sembunyikan percakapan dari daftar pengguna |
| POST | `/api/conversations/:id/messages` | JWT | Kirim pesan teks (tersimpan + broadcast Socket.IO) |
| GET | `/api/conversations/:id/messages` | JWT | Riwayat pesan (urut kronologis + `metadata` & `dealActions`) |
| POST | `/api/offers` | JWT | Penjual membuat penawaran DealHarga |
| GET | `/api/offers` | JWT | Daftar penawaran pengguna |
| GET | `/api/offers/:id` | JWT | Detail penawaran beserta riwayat |
| PUT | `/api/offers/:id` | JWT | Penjual memperbarui penawaran sebelum diterima |
| GET | `/api/offers/:id/history` | JWT | Riwayat perubahan penawaran |
| PATCH | `/api/offers/:id/cancel` | JWT | Penjual membatalkan penawaran |
| PATCH | `/api/offers/:id/accept` | JWT | Pembeli menerima penawaran |
| PATCH | `/api/offers/:id/reject` | JWT | Pembeli menolak penawaran |
| POST | `/api/maps/distance` | JWT | Hitung jarak koordinat (OSRM / fallback Haversine) |
| POST | `/api/transactions/cod/check-eligibility` | JWT | Cek jarak dan kelayakan COD |
| POST | `/api/transactions/checkout` | JWT | Checkout dari offer `accepted` (Online atau COD) |
| GET | `/api/transactions` | JWT | Daftar transaksi pengguna |
| GET | `/api/transactions/:id` | JWT | Detail transaksi |
| POST | `/api/transactions/:id/pay` | JWT | Simulasi pembayaran transaksi online |
| PATCH | `/api/transactions/:id/status` | JWT | Ubah status transaksi (`completed`, `cancelled`) |
| POST | `/api/chatbot/sessions` | JWT | Buat sesi chatbot baru |
| GET | `/api/chatbot/sessions` | JWT | Daftar sesi chatbot pengguna |
| DELETE | `/api/chatbot/sessions/:id` | JWT | Hapus sesi chatbot |
| GET | `/api/chatbot/sessions/:id/messages` | JWT | Riwayat pesan chatbot |
| POST | `/api/chatbot/sessions/:id/messages` | JWT | Kirim pesan ke Asisten VEHIX |

### Event Socket.IO

Autentikasi dilakukan dengan JWT melalui `handshake.auth.token` atau header `Authorization: Bearer <token>`.

- **Client → Server:** `conversation:join`, `conversation:leave`, `typing:start`, `typing:stop`
- **Server → Client:** `message:new`, `offer:created`, `offer:updated`, `typing:start`, `typing:stop`

## Konfigurasi Environment

Salin `.env.example` menjadi `.env` lalu isi nilainya sesuai lingkungan masing-masing. **Jangan pernah melakukan commit terhadap file `.env`.**

Variabel yang tersedia di `.env.example`:

- **Server:** `NODE_ENV`, `PORT`, `CORS_ORIGIN`
- **Database:** `DATABASE_URL`
- **JWT:** `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `ACCESS_TOKEN_EXPIRES`, `REFRESH_TOKEN_EXPIRES`
- **Cloudinary:** `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- **Gemini AI:** `GEMINI_API_KEY`, `GEMINI_MODEL`
- **Maps / COD:** `OSRM_BASE_URL` (default `https://router.project-osrm.org`), `COD_MAX_DISTANCE_KM` (default `50`)

## Menjalankan Proyek di Lokal

```bash
npm install
cp .env.example .env
npx sequelize-cli db:migrate
npm run dev
```

Untuk mode produksi:

```bash
npm start
```

## Migrasi Database

```bash
npm run db:migrate
npx sequelize-cli db:migrate:status
```

Terdapat **16 file migration** di folder `migrations/` yang mencakup tabel pengguna, profil, refresh token, kendaraan, gambar kendaraan, estimasi, favorit, alamat, draft analisis, chat (`conversations`, `conversation_participants`, `messages` + `metadata`), `deal_offers`, `offer_histories`, transaksi (`transactions`, `payments`, `transaction_status_histories`), serta chatbot (`chatbot_sessions`, `chatbot_messages`).

## Pengujian

```bash
npm test -- --runInBand
npm run test:coverage -- --runInBand
```

Hasil eksekusi terakhir (`npm test -- --runInBand`):
- **Test Suites:** `12 passed, 12 total`
- **Tests:** `91 passed, 91 total`
- **Durasi:** `189.633 s`

Pengujian mencakup: `auth.test.js`, `auth-security.test.js`, `user.test.js`, `vehicle.test.js`, `vehicle-image.test.js`, `vehicle-analysis.test.js`, `vehicle-analysis.controller.test.js`, `listing.test.js`, `marketplace-listing-enhancements.test.js`, `estimation-favorite-address.test.js`, `chat-offer-transaction.test.js`, dan `realtime-maps-dealcard.test.js`.

## Integrasi Eksternal dan Batasan Sistem

- **Estimasi Harga:** Nilai yang ditampilkan merupakan estimasi berbasis listing aktif VEHIX (minimal 3 pembanding sejenis), bukan harga jual final yang dijamin.
- **Analisis Foto AI:** Gemini tidak dapat memastikan kesehatan mesin atau kerusakan mekanis tersembunyi dari foto; lakukan inspeksi fisik sebelum bertransaksi.
- **Pembayaran Online:** Bersifat simulasi (`isSimulation: true`, status `paid_simulated` / `failed` / `refunded_simulated`), belum terhubung ke payment gateway nyata.
- **Jarak COD & Maps:** Menggunakan layanan publik OSRM tanpa API key; apabila OSRM gagal atau timeout, sistem beralih ke fallback garis lurus Haversine dengan disclaimer eksplisit.
- **Pengujian Layanan Eksternal:** Dalam suite otomatis, Cloudinary, Google Gemini, dan OSRM di-mock agar hasil test deterministik.
- **Chatbot:** Dibatasi pada topik aplikasi VEHIX dan kendaraan bekas; pertanyaan di luar ruang lingkup (misalnya coding atau kalkulator) ditolak oleh guardrail.
- **Dependensi Tidak Terpakai:** `leaflet` tercantum di `package.json` namun hanya relevan untuk peta sisi frontend.

## Deployment

Repositori ini belum menyertakan file konfigurasi deployment (seperti `vercel.json` atau Dockerfile). Untuk menjalankan di server/hosting:

1. Pastikan seluruh variabel environment pada `.env.example` telah dikonfigurasi di platform hosting.
2. Jalankan migrasi database (`npm run db:migrate`).
3. Jalankan server menggunakan `npm start` (entry point: `src/server.js`, mendukung HTTP REST API dan Socket.IO).
4. Terapkan HTTPS/TLS melalui reverse proxy atau platform hosting.

## Progress Mingguan

<!-- Rentang tanggal belum terverifikasi dari riwayat Git karena repositori baru diinisialisasi. Isi rentang tanggal sesuai catatan perkuliahan/proyek Anda. -->

### Minggu 9–10 

- Inisialisasi struktur proyek Node.js, Express 5, Sequelize 6, PostgreSQL, `.gitignore`, `.sequelizerc`, dan `.env.example`.
- Penyiapan koneksi database, middleware keamanan (`helmet`, `cors`, `express-rate-limit`), error handler, dan endpoint health check.

### Minggu 11–12 

- Pembuatan model dan migration untuk pengguna, profil, refresh token, kendaraan, gambar kendaraan, estimasi, favorit, dan alamat.
- Penyiapan konfigurasi Cloudinary, Swagger/OpenAPI, serta pola arsitektur `routes -> controllers -> services -> models`.

### Minggu 13–14 

- Implementasi autentikasi JWT dengan rotasi refresh token, pengelolaan profil pengguna, dan validasi input.
- Pengembangan fitur kendaraan, unggah gambar Cloudinary, analisis visual Gemini, riwayat estimasi harga, marketplace publik, listing penjual, favorit, dan alamat.

### Minggu 15

- Implementasi percakapan realtime dengan Socket.IO, metadata kartu DealHarga, riwayat negosiasi, transaksi online (simulasi pembayaran), dan kelayakan COD berbasis OSRM dengan fallback Haversine.
- Penambahan endpoint serta tampilan web chatbot Asisten VEHIX dengan pembatasan topik.
- Pengujian otomatis (`12 suites / 91 tests` lulus) dan perapian dokumentasi Swagger serta `README.md`.
