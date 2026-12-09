# Laporan audit dan implementasi SWAPIN

**Tanggal pemeriksaan:** 7 Desember 2026  
**Ruang lingkup:** koneksi Supabase yang dapat diperiksa tanpa kredensial, integrasi struktur data, fitur terkait, dan smoke test halaman.  
**Batas audit:** project tidak memiliki repository Git lokal. Daftar file di bawah adalah file yang disentuh atau diperiksa dalam tahap ini, bukan diff terhadap commit dasar.

## Ringkasan status

Struktur data wajib sekarang terhubung ke alur aplikasi. Pengujian algoritma dan TypeScript lulus. Build produksi dan smoke test localhost juga lulus setelah build dijalankan di direktori output terpisah. Supabase merespons pemeriksaan health dan endpoint tabel publik yang tidak membaca baris data. Login nyata, kebijakan RLS untuk data privat, dan alur admin/mitra belum dapat disahkan dari sini karena memerlukan sesi akun yang valid. Tidak ada SQL/migrasi yang dijalankan dan database tidak direset.

| Area | Status | Bukti / batas yang tersisa |
|---|---|---|
| Environment dan endpoint Supabase | Terkonfigurasi; koneksi publik terverifikasi | Variabel URL dan publishable key ditemukan tanpa menampilkan nilainya. Supabase Auth health HTTP 200. Query tabel drop_points dan clothing_items dengan limit nol HTTP 200. |
| Schema dan migrasi | File tersedia; penerapan penuh belum diverifikasi | supabase/schema.sql, supabase/donation-workflow-upgrade.sql, dan supabase/check_setup.sql tersedia. Audit ini tidak menjalankan SQL. |
| Registrasi, login, hak akses user/mitra/admin | Belum terverifikasi dengan sesi nyata | Route merender dan middleware melindungi halaman. Tanpa sesi akun audit tidak dapat memastikan sign-in, role profile, RLS privat, atau tindakan admin. |
| Stack, Queue, Linked List, rekursi, Tree, Graph | Terintegrasi dan lulus uji algoritma | Pengujian lokal mencakup operasi, kasus tepi, algoritma jalur, dan data rekursi kosong/satu/banyak. |
| Build dan halaman localhost | Lulus | Build Next.js selesai di .next-build-final; 24 route statis dan middleware berhasil dibuat. Route publik merespons 200; route terlindungi mengalihkan ke login. |

## Struktur data dan penerapan

| Struktur / lokasi | Fitur dan operasi | Alur, alasan, kompleksitas | Kelebihan, batas, status |
|---|---|---|---|
| **Stack** — src/data-structures/stack.ts; src/app/my-wardrobe/page.tsx | Undo tambah, perubahan ketersediaan, dan penghapusan pakaian. Memakai push, peek, pop. | LIFO sesuai karena Undo membalikkan aksi terbaru dulu. Operasi push/pop/peek O(1); ruang O(n) untuk n aksi yang belum di-undo. | Aksi dibalikkan ke Supabase/Storage sebelum pop. Riwayat Undo hanya di memori dan hilang saat reload. DB dan Storage bukan transaksi atomik; kegagalan jaringan perlu dicoba ulang. Terintegrasi; alur database perlu uji akun. |
| **Queue** — src/data-structures/queue.ts; src/app/pickup/page.tsx | Permintaan pending dari Supabase diurutkan created_at menaik lalu enqueue. Mitra hanya mengambil front. Memakai enqueue/dequeue/front. | FIFO menjaga permintaan lama lebih dulu. Operasi enqueue/dequeue O(1) amortisasi; ruang O(n). Queue menggunakan indeks kepala dan kompaksi berkala. | Supabase menyimpan antrean melintasi reload. Update bersyarat id/status mencegah dua mitra mengklaim baris yang sama; RLS tetap menentukan baris yang boleh diakses. Terintegrasi; perlu uji dua sesi mitra. |
| **Doubly Linked List** — src/data-structures/linked-list.ts; src/app/dashboard/page.tsx | Riwayat donasi, penjemputan, dan tukar berasal dari Supabase, disusun menjadi node; pencarian memakai searchBy, tampilan memakai traversal, sembunyikan memanggil deleteValue. | Node next/prev; tambah di ekor O(1), cari/hapus/traversal O(n), ruang O(n). Sesuai untuk riwayat dinamis yang dapat dicari dan disembunyikan. | deleteAt memperbarui tetangga, head/tail; deleteValue konsisten melaporkan hasil. Hide hanya mengubah tampilan, ID disimpan di localStorage dan bisa dipulihkan. Tidak menghapus row database. Terintegrasi; query RLS perlu uji akun. |
| **Rekursif** — src/data-structures/recursive.ts; src/app/impact/page.tsx; src/app/data-structure-lab/page.tsx | Rekap berat donasi memakai data Supabase; Lab memakai fungsi yang sama. | Base case saat indeks mencapai panjang array menghasilkan 0. Recursive case menambah nilai saat ini dan memanggil indeks berikutnya. Waktu O(n), call stack O(n). | Ringkas dan mudah dijelaskan. Rekursi terlalu dalam dapat melebihi call stack; cocok untuk rekap ukuran aplikasi. Terintegrasi; kosong, satu, banyak lulus. |
| **Tree** — src/data-structures/tree.ts; src/data-structures/clothing-categories.ts; src/app/explore/page.tsx; src/app/data-structure-lab/page.tsx | Kategori listing aktif Supabase membentuk parent group dan child kategori. Katalog memfilter semua turunan dari grup; BFS/DFS dapat dipilih. Lab mencari node dan menunjukkan traversal. | Pencarian/tambah/hapus O(n); BFS/DFS O(n) waktu dan ruang tambahan O(n). Sesuai untuk kategori bertingkat. | Remove menghitung seluruh subtree dan melepaskan node berdasarkan identitas, termasuk saudara dengan nilai sama. Grup dibuat memakai heuristik teks; kategori daun tetap berasal dari database. Inorder n-ary didefinisikan: separuh anak kiri, parent, separuh sisanya. Terintegrasi. |
| **Graph** — src/data-structures/graph.ts; src/app/distribution/page.tsx; src/components/DistributionMap.tsx; src/app/data-structure-lab/page.tsx | Titik aktif berkoordinat dari drop_points menjadi vertex. Edge berarah untuk serah-terima tipe kompatibel dalam kota yang sama dan sampai 25 km Haversine. Peta dapat menyorot jalur; Dijkstra mencari bobot total terendah; Lab menyediakan BFS/DFS. | BFS/DFS O(V+E), ruang O(V). Dijkstra scan linear O(V²+E), ruang O(V). Pembuatan graph membandingkan pasangan titik O(V²). | Bobot adalah jarak garis lurus, bukan jalan, navigasi, waktu, atau rute kendaraan. Tanpa koordinat titik tidak masuk graph. Terintegrasi; data peta live perlu akun/database dengan titik aktif. |

### Potongan algoritma inti

- RecursiveSum berhenti jika indeks mencapai panjang array; selain itu menjumlahkan nilai sekarang dengan pemanggilan recursiveSum pada indeks berikutnya.
- FIFO: halaman mitra hanya mengizinkan front antrean, memperbarui row bila status database masih sama, lalu dequeue dan memuat kembali antrean.
- Dijkstra menghitung jalur jaringan konseptual dari titik database dengan bobot jarak garis lurus.

## Pemeriksaan fitur aplikasi

| Fitur | Status pemeriksaan | Hasil / yang belum diuji |
|---|---|---|
| Beranda dan login | SSR smoke test | / dan /login HTTP 200. Tidak mengirim kredensial atau mencoba sign-in nyata. |
| Jelajah/pencarian pakaian | SSR dan integrasi kategori | /explore HTTP 200. Kategori berasal dari listing Supabase yang tersedia. Filter browser dan RLS perlu diuji dengan sesi akun. |
| Lemari pakaian | Stack terintegrasi | Route terlindungi mengarah ke login tanpa sesi. Tambah/edit/hapus/Undo ke Supabase dan Storage belum diuji interaktif. |
| Donasi dan riwayat donasi | Build dan pemeriksaan kode | Halaman dibuat oleh build; insert, validasi, status, dan izin RLS memerlukan sesi nyata. |
| Penjemputan dan antrean mitra | Queue terintegrasi | Compare-and-set melindungi klaim baris yang sama. Uji dua mitra bersamaan belum dilakukan. |
| Pertukaran dan riwayat aktivitas | Pemeriksaan kode/route | Riwayat mengambil data swap; kebijakan RLS dan perubahan status perlu uji dengan akun berbeda. |
| Peta distribusi | Graph terintegrasi | Titik aktif dan jalur dihitung dari koordinat database. Tampilan peta berautentikasi dan koordinat live belum diuji di browser. |
| Rekap dampak | Rekursi terintegrasi | Memakai data berat hasil query; data live mengikuti izin database. |
| Profil, pengaturan, admin | Build dan perlindungan route | Build membuat route. Pengelolaan user/titik dan hak admin belum diuji tanpa sesi admin. |
| Data Structure Lab | SSR smoke test | /data-structure-lab HTTP 200. Simulasi Stack/Queue/List/Rekursi berlabel lokal; kategori dan titik jaringan berasal dari Supabase. |

## Supabase dan migrasi

- Environment lokal memiliki variabel URL dan publishable key; nilai rahasia tidak ditampilkan atau dimasukkan ke laporan.
- Supabase Auth health merespons HTTP 200. Query metadata nol baris untuk drop_points dan clothing_items juga HTTP 200.
- Ini tidak membuktikan login, akses tabel privat, Storage, role admin/mitra, atau seluruh migrasi.
- Audit tidak menjalankan schema.sql, upgrade, reset, seed, atau perubahan database.
- Untuk menutup verifikasi, jalankan supabase/check_setup.sql secara baca-saja di SQL Editor; uji dengan akun user, mitra, dan admin; pastikan RLS per role. Jalankan upgrade hanya jika pemeriksaan menunjukkan migrasi dibutuhkan dan tinjau dahulu.

## Hasil pengujian aktual

- **Algoritma:** lulus untuk Stack push/pop/peek dan overflow; Queue FIFO/front/kapasitas/isEmpty; Linked List hapus head/tengah/tail dan cari; Tree BFS/DFS/postorder, hapus subtree dan nilai saudara duplikat; Graph BFS/DFS, bobot negatif, Dijkstra jalur terpendek dan tujuan tak terjangkau; graph distribusi, kategori; recursiveSum kosong/satu/banyak.
- **TypeScript:** npx tsc --noEmit lulus setelah perubahan akhir.
- **Build:** Next.js berhasil membuat 24 halaman dan middleware di direktori output terpisah .next-build-final. Build final mencakup semua perubahan tahap ini.
- **HTTP localhost:** /, /login, /explore, /data-structure-lab merespons 200. /distribution, /impact, /my-wardrobe, /pickup, /dashboard, /admin/dashboard mengarah ke /login tanpa sesi dan berakhir 200. Ini bukan uji interaktif.
- Percobaan build pertama memakai direktori .next yang sedang dipakai server sehingga gagal dengan EPERM. Build terpisah berikutnya lulus; server localhost tidak dihentikan. Build Next.js menambahkan include path types sementara ke tsconfig; entri sementara tersebut telah dibuang kembali setelah build.

## Cara pengujian melalui website

1. Jalankan npx tsc --noEmit dan npm run build.
2. Masuk sebagai akun uji. Di Lemari pakaian tambah satu pakaian, ubah ketersediaan, hapus, lalu Undo tiap aksi. Reload dan cek row Supabase. Undo memang hanya untuk sesi halaman itu.
3. Buat dua permintaan jemput pada waktu berbeda. Sebagai mitra pastikan yang paling awal menjadi satu-satunya tombol Ambil antrean aktif. Buka dua sesi mitra dan klaim request depan bersamaan; satu harus sukses, yang lain memuat status terbaru.
4. Di Jelajah pilih grup kategori dan daun; ganti BFS/DFS serta pastikan listing tetap berasal dari database.
5. Di Riwayat aktivitas cari, sembunyikan, reload, lalu pulihkan satu aktivitas. Pastikan row sumber tetap ada di Supabase.
6. Di Rekap dampak uji akun dengan nol, satu, dan beberapa donasi.
7. Di Peta distribusi tambahkan titik aktif dengan koordinat/tipe valid, cari jalur, dan pastikan jaraknya diberi label garis lurus.
8. Buka Lab struktur data dari menu donatur dan coba operasi Stack, Queue, List, rekursi, Tree, dan Graph.

## File yang disentuh atau ditambahkan

- src/data-structures/stack.ts
- src/data-structures/queue.ts
- src/data-structures/linked-list.ts
- src/data-structures/recursive.ts
- src/data-structures/tree.ts
- src/data-structures/graph.ts
- src/data-structures/clothing-categories.ts (baru)
- src/app/my-wardrobe/page.tsx
- src/app/pickup/page.tsx
- src/app/dashboard/page.tsx
- src/app/explore/page.tsx
- src/app/impact/page.tsx
- src/app/distribution/page.tsx
- src/app/data-structure-lab/page.tsx
- src/components/DistributionMap.tsx
- src/components/DonorSidebar.tsx
- src/app/globals.css
- next.config.js (output build terpisah melalui environment opsional)
- SWAPIN-DATA-STRUCTURES-REPORT.md

## Prioritas berikutnya

1. Jalankan ulang TypeScript dan production build setelah edit akhir.
2. Uji login, RLS, Storage, user/mitra/admin memakai akun uji; jangan kirim password di chat.
3. Uji halaman secara interaktif dengan akun, termasuk dua sesi mitra untuk Queue dan Undo Stack dengan foto.
4. Periksa check_setup.sql dan migrasi aktif. Jika perubahan database berisiko diperlukan, berhenti untuk persetujuan sebelum menjalankannya.

## Tindak lanjut perbaikan — 8 Desember 2026

Perbaikan source code lanjutan dilakukan tanpa menjalankan SQL, mengubah data, atau mereset Supabase.

| File | Perubahan |
|---|---|
| `src/app/admin/users/page.tsx` | Admin kini dapat mengubah role pengguna ke Pengguna lama, Sahabat SWAPIN, Kreator Kain, atau Kapten SWAPIN. Perubahan diverifikasi dari baris yang dikembalikan database; admin tidak dapat mengubah role akunnya sendiri dari halaman ini. Hak akses tetap dibatasi RLS Supabase. |
| `src/app/my-wardrobe/page.tsx` | Menambahkan edit nama, deskripsi, kategori, ukuran, dan kondisi pakaian. Edit, tambah, ubah ketersediaan, dan hapus memakai Stack Undo. Update/delete memeriksa bahwa baris benar-benar berubah. Foto yang sudah ada dipertahankan saat metadata diedit. |
| `src/app/impact/page.tsx` | Kegagalan jaringan saat memuat rekap dampak kini menampilkan error dan menghentikan indikator memuat. |
| `src/app/admin/dashboard/page.tsx` | Perubahan status donasi memakai update bersyarat dan memeriksa apakah baris berubah; halaman memuat ulang data jika status lebih dahulu berubah di sesi lain. |
| `GOOGLE-OAUTH-SETUP.md` | Memperjelas callback Google Cloud yang benar (`https://<project-ref>.supabase.co/auth/v1/callback`) dan membedakannya dari URL localhost yang dimasukkan ke daftar Redirect URLs Supabase. Ini panduan untuk error Google `redirect_uri_mismatch`; source code tidak dapat mengubah setelan Google Cloud. |

### Verifikasi tindak lanjut

- `npx tsc --noEmit`: lulus setelah perubahan akhir.
- `npm run build` dengan output terpisah `.next-verification`: lulus; 25 halaman dibuat. Entri `include` sementara yang otomatis ditambahkan Next.js ke `tsconfig.json` dikembalikan setelah build.
- Uji algoritma terisolasi: lulus untuk Stack/Queue/Linked List, recursiveSum pada data kosong/satu/beberapa nilai, Tree traversal dan hapus subtree, Graph BFS/Dijkstra/jalur tak terjangkau, validasi graph titik berkoordinat, serta kategori pakaian.
- Smoke test HTTP: port 3003 dan 3004 merespons HTTP 200 pada `/` dan `/login`. HTML halaman utama memuat stylesheet dengan `.site-shell`.
- Pemeriksaan Supabase read-only: Auth health HTTP 200; query nol baris untuk `clothing_items` dan `drop_points` HTTP 200. Query nol baris pada tabel privat tanpa sesi user memberi HTTP 401, sehingga RLS untuk akun donor, mitra, dan admin belum dipastikan.
- Login Google masih perlu diuji setelah URI callback Google Cloud dan Supabase benar. Tidak ada SQL yang dijalankan dan tidak ada baris Supabase yang dibaca atau diubah dalam pemeriksaan ini.

## Perubahan autentikasi — 9 Desember 2026

Sesuai permintaan, alur Google dihapus dari halaman login dan registrasi. Formulir email/kata sandi sekarang ditampilkan langsung; pesan OAuth lama tidak lagi ditampilkan di kedua halaman. `GOOGLE-OAUTH-SETUP.md` diberi catatan bahwa konfigurasi Google hanya berlaku jika fitur itu diaktifkan kembali.

Verifikasi: `npx tsc --noEmit` lulus; halaman `/login` dan `/register` di localhost:3003 masing-masing HTTP 200, tidak memuat tombol Google, dan menampilkan formulir email. Production build berhasil pada output terpisah `.next-email-check` dan menghasilkan 25 halaman. Tidak ada migrasi atau perubahan database.
