# Audit Sprint 31: tanpa ilustrasi, Produk untuk semua kalangan

Tanggal: 17 Desember 2026, sebelum perubahan Sprint 31. Acuan: SRS v1.3.4 bagian 15.12 (FR-176 sampai FR-185, AC-38 sampai AC-41).

Tiga audit dijalankan atas seluruh halaman publik (Beranda, Brand, Teknologi, Produk, B2B, Galeri, Testimoni, Size, Kontak, Privasi, dan versi `/en`), beserta komponen yang mereka pakai:

- anti-slop, mode After (temuan bernomor dengan aturan R-XX).
- ponytail-audit (bug, risiko, kode yang tidak perlu ada).
- checklist UX ui-ux-pro-max (aksesibilitas, sentuh, performa, layout, tipografi, animasi).

Beban yang diasumsikan: situs company profile statis hasil prerender, dibuka dari HP lewat tautan toko dan media sosial. Tidak ada beban tulis selain formulir B2B.

## Arah desain dan dial

Reading this as: company profile brand pakaian teknis untuk pembeli Shopee dan calon mitra B2B, bahasa visual lembar spesifikasi lab, dial ENERGY 1 / RHYTHM 2 / MOTION 1.

| Dial | Nilai | Alasan |
|---|---|---|
| ENERGY | 1 | Identitas dibawa tipografi DIN dan logo tech berwarna, jadi halaman tidak perlu "berteriak" dengan gambar atau efek. |
| RHYTHM | 2 | Struktur konsisten (judul, isi, satu CTA), dengan jeda yang datang dari konten: deretan logo di hero, angka Lab index, kelompok Produk per gender. |
| MOTION | 1 | Hanya status hover, active, dan fokus, ditambah satu reveal judul per section saat pertama masuk layar (FR-184a). Tidak ada yang bergerak sendiri. |

Keputusan per unsur (satu kalimat alasan):

| Unsur | Keputusan | Alasan |
|---|---|---|
| Tipografi | DIN sebagai tokoh utama: h1 dan h2 500, teks 400, penekanan 700, label spec JetBrains Mono | Satu-satunya "gambar" yang tersisa adalah huruf, jadi ukuran dan bobot memikul hirarki. |
| Warna konten | Warna tech dari API hanya untuk logo, nama tech, dan garis tipis kartu tech | Warna tech membedakan 11 system tanpa ilustrasi dan datang dari data toko, bukan dari kode. |
| Aksen | Satu aksen `--signal` untuk status "On the rack", hasil Size, dan fokus | Satu aksen untuk hal yang harus dilihat lebih dulu, bukan untuk hiasan. |
| CTA utama | Tombol primer `--fg` di atas `--bg`, satu per layar | Kontras tertinggi di halaman menandai satu langkah berikutnya. |
| Motif | Nomor indeks tech 01 sampai 11, label spec mono, garis warna tech di kartu (FR-178) | Motif itu berasal dari data nyata (urutan dan warna tech), bukan pola latar. |
| Whitespace | Section 56 px di HP dan 96 px di desktop, tanpa pembatas KnitDivider | Ruang kosong memisahkan section, jadi garis atau pola tambahan tidak perlu. |
| Garis warna kartu | Garis atas 4 px, bukan garis kiri | Garis atas menyambung ke logo di bawahnya, garis kiri adalah pola hiasan anti-slop. |
| Kartu | Hanya kartu tech di Produk; collab tetap daftar baris | Tech punya isi kaya (angka, potongan, foto), collab hanya nama dan link, jadi bentuknya memang beda. |
| Ikon | SVG inline yang sudah ada (chat, panah, chevron, tema) | Setiap ikon menandai tindakan nyata, tidak ada ikon hiasan baru. |

## Temuan

Prioritas mengikuti anti-slop: Hard Gate = TINGGI, Purpose-Gate = SEDANG, Quality Lock = RENDAH. Kolom "Sumber" menunjukkan audit yang menemukan.

| No | Halaman | Temuan | Aturan | Sumber | Prioritas | Rencana |
|---|---|---|---|---|---|---|
| 1 | Beranda | Kanvas Knit Field (grid titik tersambung) di belakang hero dan `measure-grid` (kotak 40 px) di latar hero. Pola latar tanpa informasi, dan biaya JS terbesar di halaman. | R-07, R-22, FR-176 | anti-slop, ponytail | TINGGI | Hapus `KnitField.ts`, kanvas, dan `measure-grid`. Hero dibangun dari judul, lead, deretan logo tech berwarna, dan dua CTA (FR-183a). |
| 2 | Beranda, Brand, B2B | `KnitDivider` (strip pola rajut) di antara section, dan skeleton `knit-bg` (pola titik dan garis). | R-07, FR-176, FR-178 | anti-slop | TINGGI | Hapus `KnitDivider` dan `.knit-bg`. Section dipisah whitespace. Skeleton jadi blok `--surface` polos berbingkai `--line`. |
| 3 | Produk, Teknologi | Swatch kanvas per kartu dan per panel, serta Fabric Probe. Keduanya diberi label "Ilustrasi, bukan hasil uji", artinya tidak membawa informasi. | R-22, FR-176 | anti-slop, ponytail | TINGGI | Hapus `Swatch.ts`, `FabricProbe.ts`, `SwatchView.vue`, `FabricProbeView.vue`, test, dan kunci kamus `probe.*`. |
| 4 | Semua halaman | Ticker bergerak terus tanpa pemicu pengunjung, isinya terpotong `overflow: hidden`, dan empat nama tech ditulis di kode. | R-39, FR-184a, CLAUDE.md (data tech hanya dari seed) | anti-slop, ponytail | TINGGI | Hapus `SiteTicker.vue` dan kunci `pauseTicker`, `playTicker`. Nama tech tampil lewat deretan logo di hero yang datanya dari API. |
| 5 | Semua halaman | `body { overflow-x: clip }` menyembunyikan konten yang meluber. Test AC-13 mengukur `scrollWidth` dokumen, jadi luberan tidak pernah terlihat oleh test. | R-03, langkah 6 sprint | ponytail | TINGGI | Hapus `overflow-x: clip`, lalu perbaiki luberan yang muncul. |
| 6 | Size | Ruler menunjukkan angka cm yang diketik di skala cm, bukan posisi pengunjung di tabel. Angka itu sudah ada di isian, dan baris tabel sudah ditandai. Latarnya `measure-grid`. | FR-176, R-07 | anti-slop, ponytail | SEDANG | Hapus `SizeRuler.vue` (keputusan FR-176: penggaris tidak dipertahankan). Posisi pengunjung di tabel tetap ditandai baris terpilih. |
| 7 | Size, Teknologi, semua | Gerak yang bukan hover atau fokus: penanda Size meluncur dengan jeda 400 ms, jarum Ruler, cross-fade panel Teknologi, cross-fade ganti tema, dan `scroll-behavior: smooth`. | FR-184a, R-19 | anti-slop | SEDANG | Hapus semuanya. Baris Size terpilih langsung ditandai lewat CSS, tanpa elemen penanda dan kode ukur posisi. |
| 8 | Beranda | Nomor section 01 sampai 04 meloncat (04 tanpa 03) bila testimoni kosong, dan nomor bersaing dengan nomor indeks tech (FR-178). | C-3, R-05 | ponytail | SEDANG | Nomor section di Beranda dihapus. Nomor 01 sampai 11 khusus untuk indeks tech. |
| 9 | Produk | Satu daftar panjang berisi semua tech, gender hanya label kecil. Tanpa indeks lompat, tanpa tautan ke detail, tombol beli kecil per baris potongan, tanpa foto. | FR-179 sampai FR-182a, C-3 | ui-ux-pro-max (Navigation, Touch) | SEDANG | Indeks lompat logo (geser di dalam wadahnya), kelompok Untuk pria, Untuk wanita, lalu Graphic. Kartu FR-181a, foto galeri opsional. |
| 10 | Galeri | Tombol filter kategori memakai `btn-secondary` dengan `aria-pressed`, tetapi tidak ada gaya untuk status terpilih. Pengunjung tidak melihat filter mana yang aktif. | R-39 (status terlihat), ui-ux-pro-max (state clarity) | ui-ux-pro-max | SEDANG | Pakai kelas `.choice` yang sama dengan filter lain. |
| 11 | Semua (`/icon-192.png`, `/icon-512.png`) | Ikon PWA tanpa manifest. Tidak dirujuk HTML, hanya dibuat oleh `scripts/favicon.mjs` dan dicek ada oleh test. | FR-177, ponytail (delete) | ponytail | SEDANG | Hapus kedua file, baris di `favicon.mjs`, dan pengecekan di test. Favicon, apple-touch-icon, theme-color tetap. |
| 12 | Semua | Padding samping HP 16 px, sepertiga desktop (48 px). | Langkah 6 sprint, ui-ux-pro-max (adaptive gutters) | ui-ux-pro-max | RENDAH | 24 px di HP, setengah dari desktop. |
| 13 | Semua | `useInView` memanggil `new IntersectionObserver` tanpa pengecekan. Di browser tanpa IntersectionObserver, `onMounted` melempar error. Konten tetap terlihat karena kelas reveal hanya ditambah, tetapi error itu masuk konsol. | FR-184a, ponytail (bug) | ponytail | RENDAH | Lewati observer bila tidak ada. Judul tetap terlihat tanpa animasi. |
| 14 | Test | Daftar lebar test (`WIDTHS`) belum berisi 414 px. | AC-40 | ponytail | RENDAH | Tambah 414. |

Hal yang sudah lolos dan tidak diubah: kontras token (axe bersih di Sprint 30), target sentuh 44 px, fokus `:focus-visible`, state loading, kosong, dan error di semua tampilan data, form B2B dengan label terlihat dan error dekat field, tidak ada em dash atau emoji, CTA spesifik.

Kode yang hilang (perkiraan sebelum perubahan, ponytail lean): sekitar 1.300 baris (`motion/` 990, komponen ilustrasi dan ticker 400, CSS pola 40), dikurangi sekitar 150 baris untuk Produk dan hero baru. Tidak ada dependensi yang ditambah. Angka akhir ada di bagian Hasil.

## Checklist UX ui-ux-pro-max (sebelum)

| Bagian | Status sebelum | Catatan |
|---|---|---|
| 1 Aksesibilitas | Lolos | Kontras, alt, keyboard, label, `aria-pressed` pada filter. Kecuali temuan 10 (status terpilih tidak terlihat). |
| 2 Sentuh | Lolos | 44 px di semua lebar. Hover punya `:active`. |
| 3 Performa | Perlu perbaikan | Kanvas hero dan swatch menambah JS dan kerja main thread. Gambar galeri sudah punya width, height, lazy. |
| 5 Layout | Perlu perbaikan | Temuan 5 dan 12. |
| 6 Tipografi dan warna | Lolos | `clamp()` untuk h1 sampai body, body 16 px ke atas, token semantik. |
| 7 Animasi | Perlu perbaikan | Temuan 4 dan 7. |
| 9 Navigasi | Perlu perbaikan | Produk tanpa indeks dan tanpa tautan ke detail (temuan 9). |

## Hasil

Semua 14 temuan dikerjakan. Keputusan yang perlu dicatat:

- Penggaris Size dihapus (temuan 6). Ia menunjuk angka cm yang sudah tertulis di isian, bukan posisi di tabel. Posisi pengunjung di tabel tetap ditandai: seluruh baris terpilih diberi `--raised` dan garis `--signal` di sel pertama, langsung tanpa transisi.
- Ticker dihapus seluruhnya, bukan hanya animasinya. Versi diam tetap memotong isinya dengan `overflow: hidden`, dan nama tech sudah tampil lewat deretan logo di hero.
- Tombol primer kini `--signal` di kedua tema (aksen satu-satunya untuk CTA utama). Tombol beli di kartu Produk tetap sekunder, supaya aksen tidak muncul belasan kali di satu halaman.
- Hasil Size dulu digulir saat isian ditinggalkan (blur). Tanpa `scroll-behavior: smooth`, lompatan itu terjadi saat pointer sedang ditekan di kontrol lain, sehingga klik ke tab "Dari kaos favorit" jatuh di tempat lain. Sekarang hanya pada Enter (tombol selesai di keyboard HP).
- Indeks lompat Produk tetap dipasang selama memuat, supaya tingginya sudah dipesan. Sebelumnya ia muncul setelah data datang dan menggeser section Core (CLS 0,055, sekarang 0,001).
- Logo di indeks lompat memakai nama sr-only yang `position: absolute`. Tanpa `position: relative` pada wadah, nama itu lolos dari wadah geser dan membuat halaman bergeser 800 px di 320 (ketahuan setelah temuan 5).
- Tech untuk dua gender tampil di kedua kelompok. Hanya kartu pertama yang membawa id `produk-<key>`, tujuan indeks lompat dan link lama `?tech=`.
- Favicon (permintaan tambahan): urutan tautan ikon baru, `favicon-32.png` dihapus, nginx dan `e2e/serve-dist.mjs` menyajikan `favicon.svg` dan `favicon-96.png`. `scripts/favicon.mjs` dan `brand-src/favicon-source.png` ikut dihapus, karena skrip itu akan menimpa ikon baru dengan logo lama.
- Kode: sumber frontend 381 baris ditambah, 1.688 dihapus. Tidak ada dependensi baru.

### Lighthouse lokal, mode HP (AC-41)

Build produksi di `e2e/serve-dist.mjs`, Lighthouse 12.6.0 bawaan (emulasi HP, throttling simulasi), tiga kali per halaman.

| Halaman | Performance | Accessibility | Best Practices | SEO | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|
| Beranda | 97, 95, 95 | 100 | 100 | 83 | 2,4 sampai 2,7 s | 0,001 | 35 sampai 48 ms |
| Produk | 95, 96, 94 | 100 | 100 | 83 | 2,6 sampai 2,8 s | 0,001 | 0 ms |

SEO 83 bukan bagian AC-41 dan sama dengan sebelum sprint: canonical dan hreflang menunjuk ke `https://novoidminds.id`, sedangkan uji lokal berjalan di 127.0.0.1.

### Test

- `check.sh` lolos, build bersih dengan dan tanpa DIN.
- Dengan DIN: produksi 201/201, dev 169 lolos (32 khusus produksi dilewati). Tanpa DIN: produksi 201/201, dev 169 lolos. Lebar 320, 375, 414, 768, 1024, 1440, dua tema, dua bahasa, axe 0.
- Test baru di `e2e/sprint31.spec.ts`: AC-38 (dist dan halaman tanpa canvas, manifest, ikon PWA), AC-39 (setiap tautan indeks menuju kartu, kelompok sesuai genders API, urutan Untuk pria, Untuk wanita, Graphic), AC-40 (halaman Inggris di 375 sampai 1024, sisanya di AC-13), FR-181a (chip, tombol selebar kartu, teks 16 px), FR-182a (foto per kategori tanpa peka huruf, rasio tetap), FR-183a, FR-184a (tanpa IntersectionObserver dan tanpa JavaScript), favicon baru.
- Test lama yang menguji ilustrasi dihapus (Knit Field, swatch, Fabric Probe, ticker, penggaris). Penggantinya: tidak ada animasi berjalan saat diam di Beranda, Produk, Teknologi, Size, dan baris Size ditandai langsung.

## Delivery Gate anti-slop

Bukti klik: Playwright menjalankan setiap kontrol publik (menu, tema, ID / EN, filter Teknologi, Beranda, Galeri, tab Size, formulir B2B, tautan logo hero ke panel, indeks lompat ke kartu, tombol beli ke URL Shopee, lightbox, skip link) dengan konsol bersih.

Blok 1, Hard Gate:

- R-02 PASS: pencarian em dash di diff dan file baru: 0.
- R-03 PASS: `body` tidak lagi memotong luberan, dan AC-13 serta AC-40 mengukur luberan 0 di enam lebar, dua tema, dua bahasa.
- R-17 PASS: angka hanya dari API (hitungan Lab, angka dan skor seed toko). Tidak ada statistik baru.
- R-18 PASS: testimoni hanya dari admin, section tidak tampil bila kosong.
- R-23 PASS: tidak ada aset baru buatan agen. Favicon baru dari user, logo tech dari Sprint 29.
- R-24 PASS: navigasi tidak berubah, semua tujuan ada (test AC-19 dan sitemap).
- R-25 PASS: axe color-contrast 0 di semua halaman, kedua tema. Tombol primer `--signal` lolos di keduanya.
- R-26 PASS: setiap logo dan tautan indeks punya tujuan nyata (AC-39, FR-183a). Chip potongan bukan kontrol.
- R-27 PASS: Produk, Beranda, Teknologi, Size, Galeri tetap punya loading, kosong, error. Skeleton kini blok polos.
- R-28 PASS: tidak ada FAQ.
- R-32 PASS: test keyboard (indeks lompat lalu Tab ke tombol beli, menu, Teknologi, Size), fokus `:focus-visible`.
- R-33 PASS: semua perubahan di sumber, tidak ada skrip penambal.
- R-34 PASS: semua test dan axe dijalankan di tema terang dan gelap.
- R-35 PASS: dijalankan di dev dan build produksi, bukti klik di atas, screenshot 375 dan 1440 diperiksa.
- R-36 PASS: tidak ada klaim baru. Teks baru hanya label UI (kelompok, indeks, detail, link beli).
- R-37 PASS: arah dari user (DIN, warna tech, satu aksen, whitespace), dial di atas.
- R-38 PASS: foto Produk hanya dari galeri, tanpa foto tidak ada ruang kosong atau placeholder.
- R-39 PASS: kontrol native dengan nama, `cursor: pointer` di base, hover punya `:active`, tidak ada gerak yang berjalan sendiri, filter Galeri kini menunjukkan status terpilih.
- R-40 PASS: foto Produk dan galeri punya width dan height, lazy (bukan hero). Hero tanpa gambar. Lighthouse diukur, angka di atas.

Blok 2, Purpose-Gate:

- R-01 PASS: tidak ada gradien atau glow (grep 0).
- R-04 PASS: hanya ikon SVG yang menandai tindakan, ikon play dan pause dihapus bersama ticker.
- R-06 PASS: DIN untuk karakter teknis brand, mono hanya untuk label spec pendek (SRS 6.2).
- R-07 PASS: pola latar dihapus (`knit-bg`, `measure-grid`).
- R-08 PASS: panah hanya di baris Kontak yang keluar ke WhatsApp.
- R-09 PASS: badge tech adalah data toko, tanpa kapsul.
- R-10 PASS: tidak ada blur.
- R-12 PASS: tidak ada bayangan. Satu `box-shadow` inset adalah penanda baris Size terpilih.
- R-13 PASS: tidak ada glow.
- R-14 PASS: kartu hanya untuk tech karena isinya kaya, collab tetap baris. Isi kartu berbeda menurut data (foto, angka, potongan, usulan).
- R-19 PASS: MOTION 1, hanya hover, fokus, satu reveal judul.
- R-22 PASS: ilustrasi buatan kode dihapus seluruhnya.

Blok 3, Liveliness:

- Dial ditetapkan: PASS (ENERGY 1, RHYTHM 2, MOTION 1).
- Sesuai dial: PASS (tidak ada gerak sendiri, section berbeda menurut isi).
- Satu titik fokus per layar: PASS (h1 di hero, angka di Lab index, judul kelompok di Produk, baris hasil di Size).
- Whitespace sebagai struktur: PASS (KnitDivider diganti jarak section).
- Satu aksen: PASS (`--signal` untuk CTA utama, status, hasil, fokus).
- Motif identitas: PASS (logo dan garis warna tech, nomor 01 sampai 11, label spec).
- Design Read: PASS (di bagian Arah desain).

Blok 4, Craftsmanship:

- C-1 PASS, C-2 PASS, C-3 PASS (nomor section Beranda dihapus, section kosong tidak tampil), C-4 PASS (tiga state, dua tema, enam lebar, keyboard, tanpa JS dan tanpa IntersectionObserver), C-5 PASS.
- R-05 PASS: tidak ada pola template, Beranda mengikuti isi (hero, Lab index, dua jalur, testimoni dan galeri bila ada).
- R-11 PASS: radius 2 px kontrol, 0 panel.
- R-15 PASS: CTA spesifik ("Lihat 10 material system", "Lihat detail AEZY", "Beli di Shopee, Regular").
- R-16 PASS: tanpa buzzword.
- R-20 PASS: logo tech berwarna dan DIN membuat halaman tidak bisa ditukar ke brand lain.
- R-21 PASS: terang default, toggle gelap bekerja.
- R-29 PASS: token yang sama, warna tech hanya untuk logo dan garis kartu.
- R-30 PASS: tidak meniru produk lain.
- R-31 PASS: alasan setiap keputusan ada di tabel Arah desain.
