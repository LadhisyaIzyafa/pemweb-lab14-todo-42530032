# TaskFlow - Praktikum Pertemuan 14

Aplikasi pengelola tugas kuliah berbasis RESTful JSON API
dan Fetch API menggunakan Node.js, Express, MySQL,
HTML, CSS, dan JavaScript ES6+.

## Identitas

- NIM: 42530032
- Program Studi: Teknologi Informasi
- Mata Kuliah: Pemrograman Web
- Universitas Pendidikan Nasional

## Fitur

- CRUD tugas tanpa reload halaman.
- Statistik tugas secara real-time.
- Pencarian dengan debounce 300ms.
- Filter Semua, Aktif, dan Selesai.
- Custom Modal konfirmasi penghapusan.
- Toast notification.
- Loading, Empty, Success, Idle, dan Error State.
- Prepared Statements dan rendering DOM menggunakan textContent.

## Lab Challenge

Overdue Highlight: menampilkan badge Terlambat
dan menyorot kartu tugas apabila tenggat telah
terlewati dan tugas belum selesai.

## Cara Menjalankan

1. Clone repository.
2. Jalankan `npm install`.
3. Aktifkan MySQL Server.
4. Jalankan `database.sql` satu kali pada database baru.
5. Salin `.env.example` menjadi `.env`.
6. Sesuaikan konfigurasi database.
7. Jalankan `npm run dev`.
8. Buka http://localhost:3000.

## RESTful API

| Method | Endpoint | Fungsi |
|--------|----------|--------|
| GET | /api/tasks | Menampilkan semua tugas |
| GET | /api/tasks/:id | Menampilkan detail tugas |
| POST | /api/tasks | Menambahkan tugas |
| PUT | /api/tasks/:id | Memperbarui tugas |
| DELETE | /api/tasks/:id | Menghapus tugas |

## Pengujian

- Pengujian CRUD melalui Network DevTools.
- Pengujian XSS dan SQL Injection.
- Pengujian Error Offline dan Retry.
- Pengujian persistensi data.
- Pengujian Lab Challenge Overdue Highlight.