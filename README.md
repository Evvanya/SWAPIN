# ♻️ SWAPIN — Platform Sirkular Kain

**SWAPIN** adalah aplikasi web berbasis komunitas yang bertujuan untuk mendorong penggunaan kembali kain dan pakaian serta mengurangi limbah tekstil. Melalui platform ini, pengguna dapat mendonasikan kain, mengajukan penjemputan, mencari kain yang dibagikan komunitas, dan melihat lokasi distribusi.

SWAPIN melibatkan tiga peran utama, yaitu **Kapten SWAPIN**, **Kreator Kain**, dan **Sahabat SWAPIN**, yang saling bekerja sama dalam menciptakan ekosistem penggunaan kembali bahan tekstil.

Platform ini mendukung prinsip **Sustainable Development Goals (SDGs) 12: Responsible Consumption and Production**, yaitu konsumsi dan produksi yang bertanggung jawab.

---

## ✨ Fitur Utama

### 1. Jelajah Kain
Menampilkan daftar kain yang tersedia dan telah dibagikan oleh komunitas. Pengguna dapat menjelajahi kain yang dapat dimanfaatkan kembali.

### 2. Donasi Kain dan Riwayat
Memungkinkan pengguna mencatat donasi kain dengan informasi:
- Nama atau jenis kain.
- Kondisi kain.
- Perkiraan berat.
- Tujuan donasi.
- Status dan riwayat donasi.

### 3. Penjemputan Kain
Memungkinkan pengguna mengajukan permintaan penjemputan kain dari rumah serta memantau perkembangan status permintaan.

### 4. Tugas Kreator Kain
Kreator Kain bertugas menangani proses penjemputan dan pengolahan kain melalui sistem antrean **FIFO (First In, First Out)**. Kreator dapat mengambil tugas sesuai urutan antrean dan mencatat hasil pengolahan kain.

### 5. Lemari Saya
Fitur untuk mencatat koleksi kain atau pakaian pribadi pengguna, termasuk foto dan informasi barang. Data lemari pribadi tidak otomatis menjadi tawaran komunitas. Pengguna harus membagikannya melalui fitur yang tersedia.

### 6. Peta Distribusi
Menampilkan lokasi titik kumpul dan mitra distribusi menggunakan peta interaktif. Pengguna dapat memilih lokasi terdaftar untuk menyorot titik tersebut pada peta.

*Catatan: Peta digunakan untuk melihat lokasi distribusi, bukan sebagai sistem navigasi perjalanan.*

### 7. Panel Kapten SWAPIN
Dashboard khusus Kapten SWAPIN untuk mengelola:
- Akun pengguna.
- Permintaan layanan.
- Permintaan penjemputan.
- Lokasi distribusi.

### 8. Autentikasi dan Hak Akses
Sistem autentikasi dengan pembagian hak akses berdasarkan tiga peran pengguna:
- **Kapten SWAPIN:** Mengelola sistem dan operasional platform.
- **Kreator Kain:** Menangani penjemputan dan pengolahan kain.
- **Sahabat SWAPIN:** Mengakses layanan donasi, penjemputan, jelajah kain, dan lemari pribadi.

---

## 👤 Akun Demo

Berikut akun yang disediakan untuk keperluan demonstrasi aplikasi.

| Email | Password | Role |
|---|---|---|
| `kaptenswapin@gmail.com` | `Adminswap01` | Kapten SWAPIN |
| `kreatorkainswapin@gmail.com` | `Kreatorkain01` | Kreator Kain |
| `sahabatswapin@gmail.com` | `Sahabatswap01` | Sahabat SWAPIN |

**Catatan:** Akun demo harus sudah terdaftar dan aktif di Supabase agar dapat digunakan. Kredensial tersebut hanya untuk demonstrasi SWAPIN. Hapus atau ganti informasi akun sebelum membuat repositori publik. Jangan menggunakan kata sandi tersebut pada layanan lain.

---

## 🛠️ Teknologi yang Digunakan

| Teknologi | Kegunaan |
|---|---|
| Next.js 14 | Framework aplikasi web |
| React 18 | Library antarmuka pengguna |
| TypeScript 5 | Bahasa pemrograman |
| Tailwind CSS | Styling dan desain antarmuka |
| Supabase Auth | Autentikasi pengguna |
| PostgreSQL | Basis data |
| OpenStreetMap | Peta interaktif |
| Lucide React | Ikon antarmuka |
| Vercel | Hosting dan deployment |
| GitHub | Pengelolaan repositori kode |

---

## 🚀 Instalasi dan Menjalankan Project

### 1. Persyaratan

Pastikan perangkat sudah memiliki:
- Node.js.
- npm.
- Git.
- Akun GitHub yang memiliki akses ke repositori SWAPIN.
- Proyek Supabase yang telah dibuat.

### 2. Clone Repository

Jalankan perintah berikut pada terminal:

```bash
git clone https://github.com/Evvanya/SWAPIN.git
cd SWAPIN
```

### 3. Install Dependencies

Instal seluruh dependensi yang dibutuhkan:

```bash
npm install
```

### 4. Konfigurasi Environment Variables

Buat file `.env.local` berdasarkan file contoh `.env.local.example`.

Untuk PowerShell, jalankan:

```powershell
Copy-Item .env.local.example .env.local
```

Kemudian buka `.env.local` dan masukkan konfigurasi Supabase:

```env
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<publishable-key>
```

Keterangan:
- `NEXT_PUBLIC_SUPABASE_URL`: URL proyek Supabase.
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: Publishable key dari proyek Supabase.

**Penting:**
- Gunakan Project URL dari Supabase tanpa tambahan `/rest/v1` atau `/auth/v1`.
- Jangan memasukkan `service_role` key ke variabel yang menggunakan awalan `NEXT_PUBLIC_`.
- Simpan informasi konfigurasi pribadi hanya di `.env.local`.

### 5. Konfigurasi Database Supabase

Untuk proyek Supabase yang baru, buka **Supabase Dashboard → SQL Editor**, kemudian jalankan file berikut:

```text
supabase/schema.sql
```

Jika skema dasar sudah pernah dijalankan, lanjutkan dengan urutan:

1. `supabase/donation-workflow-upgrade.sql`
2. `supabase/creator-workflow-upgrade.sql`
3. `supabase/check_setup.sql`

File tersebut digunakan untuk memperbarui alur donasi, penjemputan, tugas Kreator Kain, serta memeriksa kesiapan konfigurasi database.

Setelah seluruh query berhasil dijalankan, muat ulang aplikasi.

**Catatan:** Lokasi distribusi yang ingin ditampilkan pada peta harus didaftarkan melalui panel admin dan memiliki koordinat latitude serta longitude.

### 6. Jalankan Aplikasi

Untuk menjalankan aplikasi dalam mode pengembangan:

```bash
npm run dev
```

Buka browser dan akses:

```text
http://localhost:3000
```

Aplikasi SWAPIN sekarang dapat dijalankan secara lokal.

---

## 🦀 Backend Rust (Rencana Migrasi Bertahap)

Backend Rust belum diterapkan pada proyek SWAPIN saat ini.

Arsitektur aplikasi yang digunakan masih mengandalkan:
- Next.js sebagai framework aplikasi web.
- Supabase Auth sebagai sistem autentikasi.
- PostgreSQL sebagai basis data.

Oleh karena itu, tidak diperlukan perintah Cargo ataupun proses migrasi Rust untuk menjalankan aplikasi saat ini.

Jika migrasi ke backend Rust direncanakan pada tahap pengembangan berikutnya, diperlukan perencanaan terkait:
- Pengembangan layanan backend menggunakan Rust.
- Koneksi ke PostgreSQL.
- Perancangan dan dokumentasi API.
- Migrasi serta pemindahan data.
- Integrasi backend Rust dengan aplikasi Next.js.

---

## 📦 Perintah yang Tersedia

Berikut perintah yang dapat digunakan berdasarkan konfigurasi `package.json`.

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Menjalankan server pengembangan Next.js |
| `npm run lint` | Menjalankan pemeriksaan lint |
| `npm run build` | Membuat build aplikasi untuk produksi |
| `npm start` | Menjalankan aplikasi dari hasil build produksi |

Untuk menjalankan aplikasi dalam mode produksi, lakukan build terlebih dahulu:

```bash
npm run build
npm start
```

---

## ⚙️ Konfigurasi Environment Variables

Variabel lingkungan yang digunakan dalam aplikasi SWAPIN:

| Variabel | Deskripsi |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL proyek Supabase |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key untuk mengakses layanan Supabase dari aplikasi |

### Konfigurasi pada Vercel

Untuk melakukan deployment, tambahkan kedua variabel tersebut melalui:

**Vercel Dashboard → Project Settings → Environment Variables**

Pilih environment yang diperlukan:
- Production
- Preview

Gunakan tipe **Config** untuk variabel yang diawali `NEXT_PUBLIC_`.

Setelah mengubah environment variables, lakukan deployment ulang agar konfigurasi terbaru diterapkan.

---

## 📁 Struktur Folder Project

Berikut struktur direktori utama aplikasi SWAPIN:

```text
SWAPIN/
│
├── src/
│   ├── app/
│   │   ├── admin/                 # Dashboard Kapten SWAPIN
│   │   ├── auth/callback/         # Callback autentikasi
│   │   ├── donations/             # Donasi dan riwayat donasi
│   │   ├── distribution/          # Peta distribusi
│   │   ├── explore/               # Jelajah kain komunitas
│   │   ├── pickup/                # Permintaan dan tugas penjemputan
│   │   ├── my-wardrobe/           # Lemari pribadi pengguna
│   │   └── data-structure-lab/    # Demonstrasi struktur data
│   │
│   ├── components/                # Komponen antarmuka
│   ├── data-structures/           # Implementasi struktur data
│   ├── lib/                       # Koneksi Supabase dan fungsi pendukung
│   └── middleware.ts              # Middleware aplikasi
│
├── supabase/
│   ├── schema.sql                # Skema database awal
│   ├── donation-workflow-upgrade.sql
│   ├── creator-workflow-upgrade.sql
│   └── check_setup.sql            # Pemeriksaan konfigurasi database
│
├── public/                        # Aset statis aplikasi
├── .env.local.example             # Contoh konfigurasi environment
├── package.json                   # Dependencies dan scripts
└── README.md                      # Dokumentasi project
```

### Implementasi Struktur Data

SWAPIN juga menyediakan modul pembelajaran dan demonstrasi struktur data pada direktori `src/data-structures/`.

Struktur data yang tersedia meliputi:
- **Stack:** Struktur data dengan prinsip Last In, First Out (LIFO).
- **Queue:** Struktur data dengan prinsip First In, First Out (FIFO), digunakan untuk mendukung antrean penjemputan.
- **Linked List:** Struktur data berupa elemen yang saling terhubung.
- **Tree:** Struktur data hierarkis.
- **Graph:** Struktur data untuk merepresentasikan hubungan antarobjek.
- **Recursion:** Implementasi fungsi yang memanggil dirinya sendiri.

Tidak seluruh implementasi struktur data tersebut digunakan secara langsung pada antarmuka aplikasi. Sebagian tersedia sebagai demonstrasi pada halaman Data Structure Lab.

---

## 🌐 Deployment

Aplikasi SWAPIN telah di-deploy menggunakan platform Vercel.

**Link Aplikasi:**

https://swapin-hjvv.vercel.app

Pengguna dapat mengakses aplikasi melalui browser tanpa harus menjalankan server lokal.

---

## 🌱 Tujuan dan Manfaat

SWAPIN dikembangkan untuk memberikan alternatif dalam pengelolaan kain dan pakaian yang sudah tidak digunakan, tetapi masih memiliki nilai guna.

Manfaat yang diharapkan dari platform ini meliputi:

1. Mengurangi jumlah limbah tekstil melalui penggunaan kembali kain dan pakaian.
2. Mempermudah masyarakat dalam mendonasikan kain.
3. Menghubungkan komunitas dengan pihak yang membutuhkan bahan tekstil.
4. Mendukung kreativitas melalui pengolahan kembali kain menjadi produk bernilai guna.
5. Membangun ekosistem komunitas yang mendukung konsumsi dan produksi berkelanjutan.

---

## 📄 Lisensi

Lisensi SWAPIN belum ditentukan secara resmi.

Untuk informasi lebih lanjut mengenai penggunaan, pengembangan, atau distribusi kode sumber, silakan menghubungi pemilik proyek.
