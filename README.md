# DUITKU v2 Update

DUITKU adalah web app untuk mahasiswa Indonesia yang menggabungkan manajemen uang harian, multi-rekening, target tabungan, tugas kuliah, kalender akademik, jam realtime, dark/light mode, dan dashboard responsif untuk HP maupun PC.

## Stack

- React + Vite
- Tailwind CSS
- Zustand
- Supabase + PostgreSQL + Realtime
- Recharts
- Vercel

## Fitur v2

- Register tanpa nama tampilan. Nama tampilan bisa diisi/edit di Pengaturan.
- Email opsional. Jika kosong saat daftar, kolom email di Pengaturan tetap kosong dan bisa diisi nanti.
- Akun baru mulai dari 0: rekening kosong, transaksi kosong, target kosong, tugas kosong, grafik kosong.
- Rekening fleksibel: bank, e-wallet, cash, dan investasi.
- Saldo rekening tidak bisa minus. Pengeluaran dan nabung akan gagal jika saldo rekening tidak cukup.
- Input `Nabung` otomatis masuk ke riwayat transaksi sebagai pengeluaran kategori Tabungan.
- Rekening, target tabungan, dan riwayat transaksi bisa diedit/dihapus lewat tombol `Edit Rekening`.
- Dashboard memakai metrik `Pengeluaran Hari Ini`.
- Weekly plan dihapus. Grafik uang sekarang memakai masukan vs pengeluaran harian dan mingguan.
- Klik logo DUITKU di area aplikasi selalu kembali ke dashboard.
- Form nominal tanpa tombol tambah/kurang bawaan browser.
- Kategori `Lainnya` membuka input kategori custom.
- Tugas bisa ditambah, diedit, dihapus, diberi tanggal dan jam deadline.
- Dashboard mengurutkan tugas dari deadline paling dekat dan menampilkan sisa jam.
- Tidak memakai notifikasi email, OTP, Resend, atau reminder email.

## Jalankan Lokal

```bash
npm.cmd install
npm.cmd run assets
npm.cmd run dev
```

Buka URL yang muncul dari Vite, biasanya:

```bash
http://127.0.0.1:5173
```

## Build

```bash
npm.cmd run build
```

Hasil build ada di folder `dist`.

## Supabase

Supabase bersifat opsional untuk versi lokal. Jika ingin memakai database:

1. Buat project Supabase.
2. Buka SQL Editor.
3. Jalankan `supabase/schema.sql`.
4. Copy `.env.example` menjadi `.env.local`.
5. Isi:

```bash
VITE_SUPABASE_URL=https://project-id.supabase.co
VITE_SUPABASE_ANON_KEY=anon-key
```

Schema memakai RLS, `client_mutation_id` unik untuk mencegah data dobel, dan batas `balance >= 0` agar rekening tidak minus.

## Deploy Vercel

1. Upload project ke GitHub.
2. Import repo di Vercel.
3. Build command: `npm.cmd run build`.
4. Output directory: `dist`.
5. Isi environment variable Supabase jika memakai Supabase.
