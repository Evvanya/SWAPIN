# Menyiapkan Login Google untuk SWAPIN

> **Status saat ini:** tombol dan alur Google sudah dihapus dari halaman login dan registrasi SWAPIN. Pengguna saat ini masuk dan mendaftar menggunakan email serta kata sandi. Panduan di bawah hanya diperlukan jika integrasi Google ingin diaktifkan kembali nanti.

Sebelum tombol Google dinonaktifkan, integrasi menggunakan route `/auth/callback`. Supabase dan Google OAuth harus dikonfigurasi jika integrasi itu akan diaktifkan kembali.

1. Di Google Cloud Console, buka **Google Auth Platform → Clients**, lalu buat atau buka OAuth client bertipe **Web application**. Pada **Authorized redirect URIs**, masukkan URI callback Supabase yang persis, dengan format `https://<project-ref>.supabase.co/auth/v1/callback`. Ambil `<project-ref>` dari URL project Supabase atau salin callback URL yang ditampilkan pada konfigurasi provider Google di Supabase. Jangan masukkan `http://localhost:3003/auth/callback` di bagian Google Cloud ini.
2. Di Supabase, buka **Authentication → Sign In / Providers → Google**, aktifkan provider, lalu masukkan Google Client ID dan Client Secret. Simpan rahasia di Supabase, bukan di kode frontend atau file yang akan dibagikan.
3. Di Supabase **Authentication → URL Configuration**, set Site URL ke `http://localhost:3003` untuk pengembangan lokal. Tambahkan `http://localhost:3003/auth/callback`, `http://localhost:3003/login?confirmed=true`, dan `http://localhost:3003/update-password` ke **Redirect URLs**. Untuk produksi, ganti dengan domain website final. URL `/auth/callback` aplikasi adalah tujuan setelah Supabase selesai menangani Google; URL Google Cloud tetap callback Supabase pada langkah 1.
4. Jalankan SWAPIN di port 3003 lalu klik **Lanjutkan dengan Google**. Google akan menampilkan pemilihan akun; nama dan email diambil dari profil Google.

Role admin tetap harus sudah diberikan di profil Supabase oleh pengelola. Pendaftaran Sahabat/Kreator menyimpan role melalui kebijakan tabel `profiles`; role Kreator memerlukan migrasi aplikasi yang mengizinkan role `partner`. Login admin dan mitra memeriksa role database dan tidak memberi hak hanya karena pengguna memilih kartu role.

## Catatan uji

Jika Google menampilkan **Error 400: redirect_uri_mismatch**, periksa Authorized redirect URI di Google Cloud: nilainya harus URL Supabase `.../auth/v1/callback`, bukan alamat localhost. Setelah mengubahnya, simpan dan beri waktu agar konfigurasi berlaku. Build dan TypeScript dapat memeriksa integrasi route dan UI; login provider yang sesungguhnya harus dicoba setelah provider Google, callback URL, dan kebijakan Supabase di atas diaktifkan. Jangan mengirim Client Secret atau password melalui chat.
