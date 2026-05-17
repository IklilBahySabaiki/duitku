# Panduan Setup DUITKU v2 Update dari Nol

Panduan ini dibuat untuk menjalankan DUITKU sampai siap dicoba lokal dan siap deploy.

## 1. Install Node.js

Download dan install Node.js LTS dari website resmi Node.js.

Cek di terminal:

```bash
node -v
npm.cmd -v
```

Jika muncul versi, lanjut.

## 2. Ekstrak ZIP

Ekstrak file `duitkuV2-update.zip`.

Masuk ke folder project:

```bash
cd path\ke\folder\duitku
```

Contoh:

```bash
cd C:\Users\asus\Documents\Codex\2026-05-16\saya-ingin-membuat-web-app-berjudul
```

## 3. Install Dependency

```bash
npm.cmd install
```

Tunggu sampai selesai.

## 4. Generate Aset

```bash
npm.cmd run assets
```

Ini membuat aset gambar lokal untuk app.

## 5. Jalankan App

```bash
npm.cmd run dev
```

Buka:

```bash
http://127.0.0.1:5173
```

## 6. Buat Akun

Klik `Daftar`.

Isi:

- Username minimal 4 karakter, huruf dan angka saja.
- Email boleh dikosongkan.
- Password minimal 8 karakter, ada huruf besar, angka, dan simbol.
- Konfirmasi password harus sama.

Nama tampilan tidak ada di register. Setelah login, buka `Pengaturan` untuk mengisi nama tampilan.

## 7. Pengaturan Akun

Di `Pengaturan`, kamu bisa edit:

- Nama tampilan
- Username
- Email
- Password

Jika nama tampilan kosong, app akan menampilkan username di kanan atas dan dashboard.

## 8. Mulai dari Nol

Akun baru memang kosong:

- Belum ada rekening.
- Belum ada transaksi.
- Belum ada target tabungan.
- Belum ada tugas.
- Grafik harian dan mingguan kosong sampai kamu mencatat masukan atau pengeluaran.

Langkah pertama yang disarankan:

1. Buka `Uang`.
2. Klik `Buat baru` di Rekening Tabungan.
3. Buat rekening seperti BNI, DANA, OVO, Cash Dompet, atau lainnya.
4. Klik `Catat` untuk menambah pemasukan, pengeluaran, nabung, atau target tabungan.
5. Klik `Edit Rekening` untuk edit/hapus rekening, target tabungan, dan riwayat transaksi.

Catatan penting:

- Pengeluaran dan nabung tidak bisa membuat rekening minus.
- Jika saldo rekening 0 atau kurang dari nominal nabung, app akan menolak dan meminta kamu memilih rekening lain atau menambah uang dulu.
- Setiap nabung otomatis masuk ke `Riwayat Transaksi`.

## 9. Tugas dan Kalender

1. Buka `Kalender`.
2. Klik `Tambah Tugas`.
3. Isi judul, mata kuliah, tanggal deadline, dan jam deadline.
4. Tugas akan muncul di dashboard berdasarkan deadline paling dekat.

Tugas bisa:

- Ditandai selesai.
- Diedit.
- Dihapus.
- Diberi checklist harian.

## 10. Supabase Opsional

Kalau hanya ingin mencoba app, bagian ini boleh dilewati.

Jika ingin pakai Supabase:

1. Buat project di Supabase.
2. Buka SQL Editor.
3. Jalankan file `supabase/schema.sql`.
4. Buat file `.env.local`.
5. Isi:

```bash
VITE_SUPABASE_URL=https://project-id.supabase.co
VITE_SUPABASE_ANON_KEY=anon-key
```

## 11. Deploy ke Vercel

1. Push project ke GitHub.
2. Buka Vercel.
3. Import repository.
4. Build command:

```bash
npm.cmd run build
```

5. Output directory:

```bash
dist
```

6. Deploy.

## 12. Catatan Penting

Project ini tidak memakai notifikasi email, OTP, Resend, atau reminder email.

Untuk mencegah input dobel:

- Tombol submit dikunci saat proses simpan.
- Database Supabase memakai `client_mutation_id` unik.
- Saldo rekening dijaga di frontend dan di schema Supabase dengan batas `balance >= 0`.
