# Fullstack Task Tracker (React + Vite, Express, SQLite, JWT)

Aplikasi Task Tracker fullstack untuk mempelajari alur kerja *client–server–database*, autentikasi berbasis JWT, isolasi data per pengguna, serta struktur proyek portofolio.

## Fitur Utama
- Registrasi, login, dan logout dengan hashing password (`bcryptjs`) dan JWT.
- Protected route di frontend serta middleware verifikasi `Bearer Token` di backend.
- CRUD tugas (`GET`, `POST`, `PUT`, `DELETE`) dengan isolasi kepemilikan (`user_id`).
- Pencarian tugas via query `?q=` dan filter status (`Semua`, `Belum selesai`, `Selesai`).
- Penanganan loading, error, empty state, serta responsivitas dasar.
- Penyimpanan persisten menggunakan SQLite (`better-sqlite3`).

## Arsitektur & Struktur Folder
project/
├── client/               # React (Vite) + React Router + Axios
│   └── src/
│       ├── api.js
│       ├── App.jsx
│       ├── components/
│       └── pages/
└── server/               # Node.js + Express + Zod + JWT + SQLite
    ├── db.js
    ├── index.js
    ├── middleware/
    └── routes/

## Endpoint API
| Method | Path | Auth | Fungsi |
| :--- | :--- | :--- | :--- |
| POST | `/api/register` | Tidak | Membuat akun & mengembalikan token |
| POST | `/api/login` | Tidak | Masuk & mengembalikan token |
| GET | `/api/tasks?q=teks` | Ya | Daftar / cari tugas milik pengguna |
| POST | `/api/tasks` | Ya | Membuat tugas baru |
| PUT | `/api/tasks/:id` | Ya | Mengubah judul atau status tugas |
| DELETE | `/api/tasks/:id` | Ya | Menghapus tugas |

## Menjalankan Secara Lokal

### 1. Backend
```bash
cd server
npm install
cp .env.example .env
# Isi JWT_SECRET dan CORS_ORIGIN di .env
npm run dev
