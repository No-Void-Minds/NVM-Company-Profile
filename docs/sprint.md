# Sprint nvm-company-profile

Acuan kebutuhan: SRS v1.3 (`docs/SRS-NVM-CompanyProfile-v1.3.docx`). Bagian 15 (revisi v1.3) menggantikan bagian lain bila bertentangan. Sprint 0 sampai 11 disusun dari v1.1, Sprint 12 sampai 17 dari revisi v1.2 (SRS 14.7), Sprint 23 sampai 27 dari revisi v1.3 (SRS 15.10). Aturan kerja: `CLAUDE.md`.

## Cara kerja

- Semua fitur dibangun dulu (Sprint 0 sampai 9). Pengujian menyeluruh hanya di Sprint 10.
- Revisi v1.2 mengikuti pola yang sama: Sprint 12 sampai 15 membangun, pengujian hanya di Sprint 16.
- Akhir tiap sprint: `./scripts/check.sh`, update tabel di bawah, `git commit`.
- Status: `belum`, `jalan`, `selesai`, `tertahan`.

## Ringkasan status

| Sprint | Isi | Prio | Status |
|---|---|---|---|
| 0 | Fondasi repo, tooling, token, font, check.sh | M | selesai |
| 1 | Database: migrasi, role, seed | M | selesai |
| 2 | API publik dan inquiry | M | selesai |
| 3 | Auth admin, API admin, media, ekspor, CLI | M | selesai |
| 4 | Kerangka frontend dan komponen state | M | selesai |
| 5 | Beranda (Knit Field), Brand, Teknologi | M | selesai |
| 6 | Produk, B2B, Size, Kontak, Privasi, 404 | M | selesai |
| 7 | Galeri, Testimoni, halaman admin | M | selesai |
| 8 | Fabric Probe, ticker, prerender, audit log, filter testimoni | S | selesai |
| 9 | Docker Compose dan deploy LAN | M | selesai |
| 10 | Pengujian menyeluruh dan Delivery Gate | M | selesai |
| 11 | Rilis publik lewat Cloudflare Tunnel | - | tertahan |
| 12 | Token semantik dua tema, tombol tema, anti-kedip + hash CSP, logo, kanvas ikut tema | M | selesai |
| 13 | Kerangka i18n: route /en, kamus, tombol bahasa, error dari kode, hreflang, prerender dua bahasa | M | selesai |
| 14 | Migrasi 0003 (tech_i18n, galeri en, lang testimoni), API ?lang, docs/terjemahan.md | M | selesai |
| 15 | Identitas: Swatch, Re-weave, Ruler, strip swatch Beranda, grid ukur | M | selesai |
| 16 | Pengujian kedua tema dan kedua bahasa, AC-01 sampai AC-23, Delivery Gate | M | selesai |
| 17 | Deploy ke VM: git pull, migrate, compose up --build, cek ulang | M | selesai |
| 18 | Halaman password (site gate), pengaturan admin, Beranda tanpa strip swatch, perbaikan swatch ANTSHELL | M | selesai |
| 19 | Shopify dihapus, tujuan beli ke Shopee, link per tech dan fit, MELTWRAP disembunyikan | M | selesai |
| 20 | Dokumentasi API OpenAPI 3.1, test kesesuaian spec, Swagger UI khusus dev | S | selesai |
| 21 | Audit dan revisi dengan ponytail, anti-slop, ui-ux-pro-max | S | selesai (commit oleh user) |
| 22 | Perbaikan UI/UX dari audit Sprint 22 | S | selesai (commit oleh user) |
| 23 | v1.3: database dev lokal, migrasi 0006 (gender, kanal, url_shopify, saklar, host), API publik dan admin, OpenAPI | M | selesai |
| 24 | v1.3: pemilih bertingkat Produk, filter gender di Teknologi, Beranda, dan Size, istilah Cut dan Potongan, label tombol per kanal | M | selesai |
| 25 | v1.3: penghapusan copy D-03, judul Beranda, halaman Brand, JSON-LD, admin Pengaturan saklar dan host, Katalog gender dan link Shopify | M | selesai |
| 26 | v1.3: pengujian menyeluruh AC-01 sampai AC-33 dan Delivery Gate | M | selesai (commit oleh user) |
| 27 | v1.3: deploy ke VM (backup, git pull, migrate up 0006, compose up --build, cek ulang) | M | belum |
| 28 | v1.3.1: Produk kembali landing (semua tech dan collab sekaligus, label gender), pemilih bertingkat dihapus | S | selesai (commit oleh user) |
| 29 | v1.3.2: nama tech tanpa simbol merek dagang (FR-165), logo tech (FR-166), migrasi 0007 THERCO dan FLEXE ke Women | S | selesai (commit oleh user), deploy menunggu |
| 30 | v1.3.3: data tech dari The Lab toko (FR-167 sampai FR-175), migrasi 0008, warna tech, font DIN | M | selesai (commit oleh user), deploy menunggu |
| 31 | v1.3.4: tanpa ilustrasi dan PWA (FR-176, FR-177), Produk untuk semua kalangan (FR-179 sampai FR-182a), Beranda tanpa kanvas (FR-183a), audit tiga skill (FR-185), favicon baru | M | selesai (commit oleh user), deploy frontend menunggu |
| 32 | Produk lebih lebar, Graphic di kanan, cara beli satu tombol, logo FLEXE dan AEZY 2 (migrasi 0009) | S | selesai (commit oleh user), deploy menunggu |

---

## Sprint 0: Fondasi

1. Root: `.gitignore` (node_modules, dist, .env, backend/var, *.exe), `.editorconfig`, `.gitattributes` (`* text=auto eol=lf`, `*.sh text eol=lf`), `README.md` singkat (cara jalan dev).
2. Backend: `go mod init github.com/No-Void-Minds/nvm-company-profile/backend`, `internal/config` (baca env), `internal/httpapi` (router Gin, middleware recover, request id, security headers NFR-08), `cmd/server/main.go` dengan `GET /api/health` (sementara tanpa cek DB), `.env.example`.
3. Frontend: Vite Vue TS di `frontend/`, Tailwind v4 (`@tailwindcss/vite`), Vue Router, ESLint flat config, Prettier, vue-tsc. Proxy dev sesuai CLAUDE.md. Port 5175.
4. `src/styles/tokens.css`: `@theme` warna, font, radius, jarak dari CLAUDE.md. `@font-face` D-DIN dari `/fonts/D-DIN.ttf` (dan `D-DIN-Bold.ttf` bila ada), `@fontsource/space-grotesk`, `@fontsource/jetbrains-mono`. Gaya fokus global dan `prefers-reduced-motion` global.
5. `scripts/check.sh`: `set -euo pipefail`; backend: `gofmt -l` harus kosong, `go vet ./...`, `go build ./...`, `go test ./...`; frontend: `npx vue-tsc --noEmit`, `npx eslint .`, `npx prettier --check .`.
6. `scripts/dev-db-tunnel.sh`: `ssh -N -L 15432:127.0.0.1:5432 nvmadmin@192.168.68.69` (port Postgres di VM dibaca dari env `NVM_PG_REMOTE_PORT`, default 5432).

## Sprint 1: Database

1. `deploy/sql/00-bootstrap.sql` (dijalankan user sekali sebagai superuser): buat role `compro_migrator` dan `compro_app` (password dari `\set` atau ganti manual), database `nvm_compro` milik `compro_migrator`, cabut hak `PUBLIC`, beri `compro_app` CONNECT dan USAGE skema, plus `ALTER DEFAULT PRIVILEGES FOR ROLE compro_migrator` agar tabel baru otomatis bisa DML oleh `compro_app`.
2. Migrasi golang-migrate di `backend/migrations/` sesuai SRS bagian 8: techs, collabs, size_charts, gallery_items, testimonials, inquiries, admin_users, sessions, audit_log. Pakai `CHECK` untuk enum (source, kind, status), index untuk filter (inquiries.status, inquiries.created_at, gallery_items.category, testimonials.published).
3. Migrasi seed: `0002_seed.up.sql` berisi INSERT dari `internal/db/seed/*.json` (tulis SQL-nya langsung, isi persis sama dengan JSON). JSON tetap disimpan sebagai sumber.
4. `sqlc.yaml` (engine postgresql, pgx/v5, output `internal/db/sqlc`), query awal di `internal/db/queries/`.
5. `GET /api/health` ikut cek `pool.Ping`.
6. Tulis di README perintah migrasi: `migrate -path backend/migrations -database "$MIGRATOR_URL" up`.

## Sprint 2: API publik

1. `content`: `GET /api/techs`, `/api/collabs`, `/api/lab-stats` (jumlah tech, jumlah on_rack, tahun 2021 dari config `BRAND_EST_YEAR`), `/api/gallery?category=`, `/api/testimonials?source=&tech=` (hanya published), `/api/size-charts/:key` (404 NOT_FOUND bila tidak ada).
2. `inquiry`: `POST /api/inquiries` dengan validasi FR-42, honeypot field `website` (isi = tolak diam-diam dengan 201 palsu tanpa simpan), header `Idempotency-Key` wajib (UUID), rate limit 5 per jam per IP (in-memory token bucket, kunci = hash IP dengan salt dari env), kode `B2B-` + 6 karakter Crockford base32. Simpan `consent_at`.
3. `GET /sitemap.xml` (semua route publik + deep link `/teknologi#...` tidak perlu) dan `GET /robots.txt` (disallow `/admin`). Base URL dari env `PUBLIC_BASE_URL`.
4. Cache-Control: data publik `max-age=60`, media `max-age=31536000, immutable`.

## Sprint 3: Admin

1. `auth`: argon2id (m=64MB, t=3, p=2), sesi token 32 byte acak, disimpan sebagai hash SHA-256, cookie `nvm_compro_sid` HttpOnly, SameSite=Lax, Secure bila `COOKIE_SECURE=true`. Idle timeout 8 jam. CSRF token per sesi, dikirim lewat header `X-CSRF-Token`. Rate limit login 10 per 15 menit per IP.
2. Endpoint admin sesuai SRS 7.4. Testimoni tidak bisa `published=true` bila `blurred_confirmed=false` (409 CONFLICT, BR-02).
3. `media`: terima multipart, cek magic bytes (JPEG, PNG, WebP), maks 8MB, buang EXIF dengan decode ulang, simpan varian lebar 480, 960, 1600 ke `MEDIA_DIR` dengan nama UUID, layani di `/media/...`.
4. `export`: `GET /api/admin/inquiries/export?format=csv|xlsx`, kolom lengkap, waktu Asia/Jakarta, nama file `inquiries-YYYYMMDD.csv`.
5. `cmd/compro-admin`: `create-user <username>` (password dibaca dari stdin tanpa echo), `reset-password <username>`, `purge-inquiries` (hapus inquiry > 12 bulan, BR-03).

## Sprint 4: Kerangka frontend

1. `api/client.ts`: fetch wrapper, parsing format error, header CSRF untuk mutasi admin, tipe respons di `api/types.ts`.
2. Komponen state bersama: `StateLoading` (skeleton garis rajut), `StateEmpty`, `StateError` (tombol Coba lagi), dan composable `useAsync`.
3. Layout publik: skip link, header tetap (FR-01) dengan menu panel penuh di bawah 1024px (fokus terkunci, Escape menutup), footer (FR-04, link marketplace yang belum ada tidak ditampilkan).
4. Router: `/`, `/brand`, `/teknologi`, `/produk`, `/b2b`, `/galeri`, `/testimoni`, `/size`, `/kontak`, `/privasi`, `/admin/*`, 404. Lazy load selain Beranda. Judul dan meta per route (`useHead` sederhana sendiri, tanpa library).
5. Komponen dasar: Button (primer, sekunder, link), SpecLabel (mono kapital), SectionHeading dengan nomor, KnitDivider, IconSvg.
6. `composables/useReducedMotion.ts` dan `useInView.ts`.

## Sprint 5: Beranda, Brand, Teknologi

1. `motion/KnitField.ts`: Canvas 2D grid titik tersambung, jarak titik sekitar 22px desktop dan 28px mobile, batas 1.800 / 600 titik, DPR maks 2. Pointer menarik titik dalam radius sekitar 120px, titik kembali dengan pegas teredam (stretch and recovery). Sentuh juga didukung. Berhenti saat keluar viewport atau tab tersembunyi. Reduced motion: gambar diam satu frame. Warna garis `line`, titik dekat pointer `bone`.
2. Beranda (FR-10 sampai FR-13): hero "Fabric first." dengan kanvas, CTA "Lihat 11 material system" dan "Belanja di Shopify"; panel Lab index dari `/api/lab-stats` (sembunyikan angka on the rack bila 0); potongan Core vs Graphic, B2B; potongan Testimoni dan Galeri hanya bila ada data.
3. Brand (FR-15, FR-16): pernyataan brand, Engineered to perfection, tiga tahap (SRS 3.2), garis waktu hanya "2021, Bandung".
4. Teknologi (FR-20 sampai FR-24): index 01 sampai 11, panel kanan sticky di desktop (ganti saat hover, fokus, klik; transisi 240ms), accordion satu terbuka di bawah 1024px, filter Your day (role radiogroup atau tombol `aria-pressed`), ringkasan "NN fit", deep link `#lab-<key>`, tombol Shopify disembunyikan bila tidak on_rack.
5. Spec reveal untuk judul section (sekali, IntersectionObserver).

## Sprint 6: Produk, B2B, Size, Kontak

1. Produk (FR-30 sampai FR-32): matriks tech x fit untuk Core (tabel semantik, scroll horizontal di dalam wadah ber-`tabindex="0"` dan berlabel di layar kecil, bukan scroll halaman), daftar collab Graphic dengan status Coming soon.
2. B2B (FR-40 sampai FR-44): dua jalur, formulir dengan validasi sama seperti backend, pesan error per field terhubung lewat `aria-describedby`, Idempotency-Key dibuat sekali per isi formulir, layar sukses dengan kode dan tombol WhatsApp.
3. Size (FR-70 sampai FR-75): `composables/useSizeRecommendation.ts` berisi parser baris size chart, pencocokan tinggi (FR-71), pencocokan kaos favorit (FR-72), deteksi di antara dua ukuran. Halaman: pilih tech, pilih fit, tab Mode A dan B, tabel dengan baris terpilih ditandai (Size marker), catatan toleransi, tombol Shopify dan WhatsApp, state belum tersedia.
4. Kontak (FR-80, FR-81), halaman Kebijakan Privasi (NFR-10: data yang disimpan, tujuan, simpan 12 bulan, cara minta hapus lewat WhatsApp), halaman 404.

## Sprint 7: Galeri, Testimoni, Admin

1. Galeri (FR-50 sampai FR-53): masonry CSS columns, filter kategori dari data, lightbox dengan fokus terkunci, panah, keyboard, swipe, `srcset`.
2. Testimoni (FR-60, FR-61, FR-64): kartu tangkapan layar dengan sumber, tanggal, tech, rating, transkrip yang bisa dibuka.
3. Admin: login, layout admin, halaman Galeri, Testimoni (centang buram wajib sebelum publish), Size chart (editor baris + pratinjau tabel), Tech dan Collab (toggle), Inquiry (filter, detail, status, tombol ekspor CSV dan XLSX). Semua dengan state loading, kosong, error, dan konfirmasi hapus memakai dialog sendiri (bukan `window.confirm`).

## Sprint 8: Should

1. `motion/FabricProbe.ts` (FR-25) di panel detail tech, satu varian per kebutuhan, label "Ilustrasi, bukan hasil uji".
2. Ticker (FR-03) dengan tombol jeda, isi tanpa program member.
3. Prerender route publik saat build (NFR-12), pilih cara paling ringan (contoh script Node yang memakai `vite build --ssr` + render route ke HTML). Kalau memakan waktu lebih dari 45 menit, tandai `tertahan`.
4. Audit log admin (FR-96) dan filter sumber/tech di Testimoni (FR-62), ringkasan angka FR-63.

## Sprint 9: Docker dan deploy LAN

1. `backend/Dockerfile` multi-stage ke distroless, `frontend/Dockerfile` build lalu Nginx (`nginx.conf`: SPA fallback, proxy `/api`, `/media`, `/sitemap.xml`, `/robots.txt` ke backend, gzip, cache aset).
2. `deploy/docker-compose.yml`: service backend dan frontend, jaringan ke container Postgres yang sudah ada, volume `/srv/nvm-compro/media`, port 8092.
3. `deploy/.env.example` dan langkah deploy di README (bootstrap SQL, migrate, create-user, compose up, backup harian pg_dump + arsip media 14 hari).

## Sprint 10: Pengujian menyeluruh

1. Unit test Go: validasi inquiry, kode inquiry, rate limit, auth (hash, sesi, CSRF), aturan BR-02, parser size chart.
2. Unit test frontend (Vitest): `useSizeRecommendation` termasuk AC-04.
3. Uji API dengan curl terhadap database dev.
4. Uji browser Playwright: AC-01 sampai AC-16, lebar 320, 375, 768, 1024, 1440, keyboard-only, reduced motion, console bersih.
5. Lighthouse mobile Beranda (AC-14).
6. Delivery Gate: satu baris PASS/FAIL per poin AntiSlop beserta bukti. Ada FAIL berarti belum rilis.

## Sprint 11: Rilis publik

Tertahan sampai atasan menyetujui. Domain: `novoidminds.id`.

Rencana: tanpa service cloudflared di compose. Tunnel Cloudflare yang sudah ada berjalan sebagai service sistem di VM dan diarahkan ke `http://localhost:8092`. Nginx memercayai `CF-Connecting-IP` hanya dari gateway jaringan `compro` (`COMPRO_GATEWAY_IP`), `COOKIE_SECURE=true`, `PUBLIC_BASE_URL=https://novoidminds.id`. Langkahnya di README bagian Rilis publik.

## Sprint 12: Dua tema

1. `tokens.css`: token semantik `--bg`, `--surface`, `--raised`, `--fg`, `--muted`, `--line-strong`, `--line`, `--signal`. Nilai terang dari SRS 14.2 di `:root` (default, termasuk prerender), nilai gelap dari token v1.1 di `[data-theme='dark']`. `color-scheme` per tema (FR-105). Semua pemakaian warna lama diganti ke token semantik.
2. Tombol tema di header publik dan admin (FR-101, FR-106): ikon SVG matahari dan bulan, `aria-pressed`, simpan di localStorage dengan try/catch. Transisi warna 150 ms, tanpa transisi saat reduced motion.
3. Skrip inline anti-kedip di `index.html` (FR-102), hash sha256 di CSP `nginx-security-headers.conf`. Prerender gagal bila hash tidak cocok. `meta theme-color` ikut tema.
4. Logo tampil benar di kedua tema (FR-104).
5. Knit Field dan Fabric Probe membaca warna dari token dan menggambar ulang saat tema berganti (FR-103).

## Sprint 13: Kerangka i18n

1. Route `/en/...` untuk semua route publik (FR-110). Path adalah sumber bahasa, tanpa redirect dari browser.
2. Kamus `src/i18n/id.ts` (sumber tipe) dan `en.ts` (wajib memenuhi tipe itu, FR-112). Composable kecil tanpa library.
3. Tombol ID / EN di header, menjaga halaman dan hash (FR-111).
4. Pesan error API dari kode error lewat kamus (FR-116).
5. SEO (FR-117): `html lang`, hreflang id, en, x-default, canonical per bahasa, `og:locale`, sitemap dengan alternatif bahasa. Prerender kedua bahasa.
6. Admin tetap Indonesia (FR-118).

## Sprint 14: Konten dua bahasa

1. Migrasi `0003`: tabel `tech_i18n` (isi `en` dari kolom `techs` yang sudah ada, `id` dari terjemahan), kolom `alt_en` dan `caption_en` di galeri, kolom `lang` di testimoni (default `id`). Aman untuk database produksi yang sudah berisi data.
2. API `GET /api/techs?lang=id|en` (FR-113), galeri memakai versi Inggris bila diisi (FR-115). Admin galeri dan testimoni bisa mengisi kolom baru.
3. Elemen transkrip testimoni memakai atribut `lang`.
4. `docs/terjemahan.md`: kunci, teks EN, teks ID untuk semua terjemahan baru (FR-114).

## Sprint 15: Identitas Lab Notebook

1. Swatch (SRS 14.5): Canvas 2D prosedural dari data tech, di panel Teknologi, baris tech Produk, dan strip 11 swatch Beranda. Diam saat reduced motion, berhenti di luar viewport. Label Ilustrasi, bukan hasil uji.
2. Re-weave saat tech berganti di Teknologi (400 ms).
3. Ruler di Size: penggaris cm ke nilai yang diisi, lalu menunjuk baris ukuran.
4. Grid ukur di hero dan Size.

## Sprint 16: Pengujian revisi

AC-01 sampai AC-23 di kedua tema dan kedua bahasa, axe dan kontras di 17 halaman dan 5 lebar, Lighthouse mobile Beranda ID dan EN, Delivery Gate ulang.

## Sprint 17: Deploy revisi

Di VM: `git pull`, migrasi `0003`, `docker compose up -d --build`, cek ulang situs dan admin.

## Sprint 18: Halaman password

Permintaan user setelah v1.2, dengan kode FR-120 dan seterusnya (di luar SRS v1.2).

- FR-120 Data: migrasi `0004` menambah `site_settings` (key, value jsonb, updated_at, updated_by) dengan `password_gate` = `{"enabled": true}`. Default aktif. Aman untuk database berisi data.
- FR-121 Gate: `GET /api/gate` menjawab 204 bila gate mati atau ada sesi admin valid, 401 bila terkunci. Status di-cache di memori dan langsung diganti saat admin mengubahnya. Nginx `auth_request` untuk semua halaman HTML, semua `/api/*` publik (termasuk POST inquiry), dan `/media/`. Selalu lewat: aset build, font, logo, `/admin`, `/api/admin/*`, `/api/health`, `/api/gate`, halaman password.
- FR-122 Saat gate aktif: HTML dan API publik `Cache-Control: private, no-store` + `X-Robots-Tag: noindex`, robots `Disallow: /`, sitemap 404.
- FR-123 Halaman password `/password` dan `/en/password`: desain v1.2, dua tema, dua bahasa, logo, satu kalimat, form login admin, error dengan bahasa manusia, aria-live.
- FR-124 Tujuan setelah login hanya path relatif di situs ini (tolak URL absolut, `//`, backslash, skema lain).
- FR-125 Admin "Pengaturan": saklar halaman password, status, kapan dan oleh siapa terakhir diubah, dialog konfirmasi dua arah, tercatat di audit log.
- FR-126 Beranda tanpa strip swatch 11 tech. Swatch di Teknologi dan Produk tetap.
- FR-127 Swatch ANTSHELL: cangkang tampil sebagai lapisan luar bergaris di atas rajutan, bukan kotak polos.
- Pengujian di sprint ini: unit test Go, Vitest validasi tujuan, Playwright di `nvm_compro_test`, perintah curl di VM untuk Nginx.

## Sprint 19: Tujuan beli ke Shopee

Toko Shopify belum dibuka, jadi semua tujuan beli pindah ke Shopee. Kode FR-130 dan seterusnya (di luar SRS v1.2).

- FR-130 Tanpa Shopify: tombol belanja di header (desktop dan menu HP) dihapus. Tidak ada link, teks, atau konstanta Shopify di frontend, kamus id/en, footer, README, dan komentar kode.
- FR-131 Toko Shopee: tombol kedua hero Beranda "Belanja di Shopee" / "Shop on Shopee" ke `https://shopee.co.id/novoidminds`. Alamat yang sama di `VITE_SHOPEE_URL` (`deploy/.env.example`) dan di footer.
- FR-132 Matriks Produk: "Lihat" hanya bila ada link untuk tech dan fit itu. Fit yang ada tanpa link tampil "-". Collab dengan `url` tampil sebagai link ke koleksi Shopee, tanpa `url` sebagai teks biasa. Status Coming soon tetap.
- FR-133 Detail tech di Teknologi: daftar link per fit, atau satu link untuk tech tanpa fit. Tech tanpa link tidak menampilkan apa pun. Tombol Size tetap.
- FR-134 Tech tersembunyi (`techs.visible = false`, awalnya MELTWRAP) tidak tampil di Teknologi, Produk, filter Your day, Size, B2B, API publik, dan Lab index (10 material system, nomor 01 sampai 10). `#lab-meltwrap` tidak membuka apa pun.
- FR-135 Link ke Shopee buka tab baru dengan `rel="noopener noreferrer"` dan teks tersembunyi "(buka di tab baru)" / "(opens in a new tab)".
- FR-136 Validasi link di backend dan frontend: kosong, atau `https://` dengan host persis `shopee.co.id`. Tolak skema lain, userinfo (`@`), port, host mirip, spasi, dan backslash. Disimpan apa adanya, query tidak dibuang.
- FR-137 Admin "Tech dan collab": per tech saklar "Tampil di situs", status On the rack, link per fit (atau satu link untuk tech tanpa fit). Per collab status dan link koleksi. Semua perubahan masuk audit log, respons admin no-store.
- FR-138 Data: migrasi `0005` menambah `tech_links` (tech_key, fit nullable, url, sort), `collabs.url`, `techs.visible` default true, MELTWRAP false, dan 21 link awal. Aman untuk produksi: tidak menghapus data, tidak menyentuh on_rack.

## Sprint 20: Dokumentasi API

Kontrak SRS 7.4 ditulis sebagai OpenAPI 3.1 dan dijaga test. Tidak ada perubahan perilaku API.

1. `docs/openapi.yaml`: semua route di router (publik, admin, gate, health, sitemap, robots, media, dan route dev `/api/docs`). Per endpoint: method, path, ringkasan bahasa Indonesia, parameter termasuk `?lang=id|en`, body, semua status, dan skema dari tipe Go. Komponen bersama: format error dan kodenya, cookie `nvm_compro_sid` dan `X-CSRF-Token`, `Idempotency-Key`, rate limit dan 429, 401 dari Nginx saat situs dikunci, Cache-Control. Servers: `https://novoidminds.id` dan `http://127.0.0.1:8082`. Contoh hanya dari seed (tech aezy, size chart aezy-regular).
2. Test backend: spec valid (kin-openapi), route router dan spec sama dua arah, respons handler cocok dengan skema. Berjalan di `go test` dalam `check.sh`.
3. Swagger UI di `GET /api/docs` dan `/api/docs/openapi.yaml` hanya bila `GIN_MODE=debug`. Di release route tidak terdaftar (404). Aset lokal, bukan CDN.
4. README bagian Dokumentasi API.

## Sprint 21: Audit dan revisi

Audit seluruh repo dengan tiga skill, lalu revisi hanya temuan yang disetujui. Fitur, perilaku, kontrak API (`docs/openapi.yaml`), skema database, dan domain tidak berubah tanpa persetujuan. Identitas desain v1.2 tetap. Agen tidak commit dan tidak push.

1. Tahap 1, audit tanpa mengubah kode: `/ponytail-audit` (fokus duplikasi), anti-slop mode After (ui, human, copywriting, code), ui-ux-pro-max (design system, ux, typography, stack vue) sebagai pembanding. Hasil di `docs/audit-sprint21.md`.
2. Tahap 2, revisi per batch kecil untuk nomor yang disetujui, `check.sh` dan `npm run build` tiap batch. Yang ditunda ditandai komentar `shortcut:`.
3. Setelah semua batch: Playwright penuh di dev dan build produksi (`nvm_compro_test`), axe di dua tema, Lighthouse mobile Beranda ID dan EN, uji OpenAPI, `/ponytail-review` atas seluruh diff.
4. Laporan: status per nomor temuan, baris sebelum dan sesudah per folder, hasil test, Delivery Gate anti-slop, daftar `shortcut:`, file per batch, usulan pesan commit.

## Sprint 22: Perbaikan UI/UX

Temuan `docs/audit-sprint22.md` dikerjakan kecuali 9 (pagination Inquiry dan Log audit, ditunda karena butuh perubahan API). Kontrak API, database, domain, dan identitas v1.2 tetap. Anti-slop mode During, ui-ux-pro-max sebagai pedoman, ponytail untuk ukuran kode. Agen tidak commit dan tidak push.

1. Produk: daftar per tech di bawah 1024 px (swatch, nama, link per fit, fit tanpa link tetap terlihat), matriks di layar lebar.
2. Size: kolom ukuran menempel saat tabel digeser, petunjuk geser yang terlihat, baris terpilih tetap ditandai.
3. Size: petunjuk tanpa kata arah.
4. Size: hasil digulir ke layar setelah isian selesai (Enter atau keluar dari isian), tanpa animasi saat reduced motion, `aria-live`, `enterkeyhint`. Fokus tetap di isian.
5. Size: catatan asli toko di dalam `<details>` di versi ID.
6. Beranda: hero lebih pendek di HP, Knit Field tetap.
7. B2B: checkbox tech dalam grid responsif, satu fieldset.
8. Admin: navigasi dilipat ke tombol menu di HP (Escape menutup, fokus kembali).
10, 11, 12. Admin Inquiry sebagai kartu di HP, lompatan ke tech di Katalog, judul kolom tabel memakai skala teks yang ada.

Setelah itu: `check.sh`, build, Playwright dev dan produksi dengan test baru, axe dua tema, Lighthouse Beranda ID dan EN, checklist ui-ux-pro-max, screenshot sebelum dan sesudah di `docs/audit-sprint22/sesudah/` (tidak masuk git), `/ponytail-review`.

## Sprint 23: Lingkungan dev, data, dan API (v1.3)

1. Dev dan test memakai PostgreSQL 18 lokal di `127.0.0.1:5432`, database `nvm_compro_test`. `deploy/sql/00-bootstrap.sql` menerima variabel `db` dan hanya membuat role yang belum ada. Tunnel hanya untuk admin produksi.
2. `BRAND_EST_YEAR` dihapus dari config, compose, `.env.example`, dan respons `/api/lab-stats` (FR-163).
3. Migrasi 0006: `techs.genders` dan `collabs.genders` (FR-140, nilai awal SRS 15.3), `tech_links.channel` dengan kunci unik tech, cut, kanal (FR-152), `collabs.url_shopify`, `buy_channel` dan `shopify_host` di `site_settings` (FR-150, FR-151). Link Shopee, on_rack, dan visible tidak disentuh.
4. API publik: `?gender=men|women` di techs, collabs, lab-stats (FR-141, FR-148), satu link beli per item sesuai saklar dengan fallback ke Shopee (FR-153), field `channel` untuk label tombol.
5. API admin: gender tech dan collab, link Shopify per cut dan collab dengan validasi host saat disimpan, `PUT /api/admin/settings/buy-channel`, `PUT /api/admin/settings/shopify-host`, `GET /api/admin/settings/shopify-missing` (FR-155). Mutasi lewat CSRF dan log audit.
6. Cache publik techs, collabs, lab-stats menjadi `no-cache` (FR-157). sqlc, OpenAPI, dan test kesesuaian spec diperbarui. Uji migrasi up, down, up (AC-33).

## Sprint 24: Frontend struktur produk (v1.3)

1. Produk: pemilih bertingkat Gender, Lini, Tech atau Collab, Cut. State di query `g`, `line`, `tech`, `cut`. `router.push` saat turun satu tingkat, `router.replace` saat mengganti pilihan, query tidak valid dibersihkan ke tingkat valid terakhir (FR-142, FR-180 sampai FR-182).
2. State kosong dengan tombol kembali (FR-143), loading dan error dari `components/state/`.
3. Istilah Cut dan Potongan di UI publik (FR-144). Filter gender di Teknologi (FR-145), Beranda (FR-183), dan Size (FR-146). Label tombol beli per kanal (FR-154).
4. Garis tipis antar tingkat pemilih, transisi 160 ms dengan versi reduced motion, target 44 px, baris pilihan bergeser di wadahnya sendiri.

## Sprint 25: Copy dan admin (v1.3)

1. Hapus teks D-03 dan FR-160 dari kamus, meta, JSON-LD, prerender, footer, dan `docs/terjemahan.md`.
2. Judul Beranda "Engineered to perfection." (FR-161). Brand tanpa judul slogan dan tanpa garis waktu, tombol material system di akhir tiga tahap (FR-162). JSON-LD tanpa foundingDate dan alamat (FR-163).
3. Admin Pengaturan: saklar kanal dengan jumlah link Shopify kosong sebelum simpan, kolom domain toko Shopify (FR-155). Admin Katalog: centang Men dan Women, link Shopify di samping Shopee (FR-147, FR-156).

## Sprint 26: Pengujian menyeluruh (v1.3)

1. `check.sh`, test Go (migrasi, gender, kanal dan fallback, host, cache, CSRF, audit), Vitest pemilih.
2. Playwright dan axe-core AC-01 sampai AC-33, dua tema, dua bahasa, lebar 320 sampai 1440, keyboard pemilih. AC-24 grep build produksi.
3. Delivery Gate anti-slop, hapus data uji dari `nvm_compro_test`.

## Sprint 27: Deploy (v1.3)

Backup, `git pull`, `migrate up` (0006) ke `nvm_compro`, `compose up -d --build` untuk backend dan frontend, cek ulang situs publik dan admin.

## Sprint 28: Produk kembali landing (v1.3.1)

1. Produk menampilkan semua tech yang tampil (Core, dengan swatch, potongan, dan tombol beli sesuai saklar) lalu semua collab (Graphic), masing-masing dengan label Men atau Women. State loading, kosong, error per section.
2. Link lama `?tech=<key>` menggulir ke item itu setelah data tampil, `g`, `line`, `cut` diabaikan.
3. Pemilih bertingkat, `productPicker.ts` dan test-nya, serta kunci kamus pemilih dihapus. Filter gender Teknologi, Beranda, Size tetap.
4. AC-25 dan AC-26 baru di `e2e/v13.spec.ts`, Playwright dan axe lokal, data uji dibersihkan.

## Sprint 29: Tanpa simbol merek dagang, logo tech, koreksi gender (v1.3.2)

1. FR-165: nama tech tampil tanpa simbol merek dagang di UI, meta, JSON-LD, prerender, OpenAPI, dan dokumen. AC-24 ditambah: build tidak berisi karakter itu.
2. FR-166: komponen `TechMark` menampilkan logo (mask satu warna) di Produk, Teknologi (daftar dan panel detail), nama tetap terbaca pembaca layar, forced-colors tetap terlihat, ukuran tetap sebelum file dimuat.
3. Tabel 15.3: migrasi 0007 memindah THERCO dan FLEXE ke Women hanya bila masih `{men}`, down dengan syarat sama. Seed dan test ikut, diuji up, down, up.
4. Playwright dan axe lokal, data uji dibersihkan. Deploy berikutnya menjalankan `migrate up` (0007).

## Sprint 30: Data tech dari The Lab toko (v1.3.3) dan font DIN

1. Migrasi 0008 dan seed: kolom FR-167 (partner, badge, keunggulan, angka dan pembanding, skor dan pembanding, struktur, material, berat, potongan toko, warna terang dan gelap, teks tambahan logo, status), 11 tech persis dari rangkuman The Lab 2 Desember 2026. Kebutuhan hot, shape, move, soft, wind, layer. Uji up, down, up (AC-37).
2. Teknologi: panel urut FR-174, angka "Hingga" dengan kalimat pembanding (FR-168), skor titik skala 5 (FR-169), bagian kosong tidak tampil, Your day enam pilihan label toko (FR-172).
3. Warna tech di TechMark (FR-170, FR-171), Produk berisi ringkasan FR-174, status usulan FR-173.
4. Font DIN berbayar di luar repo, D-DIN sebagai cadangan. Test lolos dengan dan tanpa folder DIN.
5. AC-34 sampai AC-36, Playwright dan axe lokal, data uji dibersihkan.

## Sprint 31: Tanpa ilustrasi, Produk untuk semua kalangan (v1.3.4)

1. Audit tiga skill (anti-slop After, ponytail-audit, checklist UX ui-ux-pro-max) di semua halaman publik sebelum perubahan, dicatat di `docs/audit-sprint31.md` beserta dial desain (FR-185).
2. Hapus Knit Field, KnitDivider, swatch, Fabric Probe, ticker, penggaris Size, dan ikon PWA 192 dan 512 (FR-176, FR-177).
3. Beranda: hero dari judul, lead, dan deretan logo tech berwarna sebagai tautan (FR-183a). Section lain dirapikan dengan prinsip yang sama.
4. Produk: indeks lompat logo, kelompok Untuk pria, Untuk wanita, lalu Graphic, kartu FR-181a, foto galeri opsional per key tech (FR-179 sampai FR-182a).
5. Animasi hanya hover, fokus, dan reveal judul sekali (FR-184a). Mobile dari 320 sampai 1440 px.
6. AC-38 sampai AC-41, Playwright dan axe dengan dan tanpa DIN, Delivery Gate anti-slop. Tambahan: favicon baru (ico, png 96, svg, apple-touch-icon).

## Sprint 32: Produk lebih lebar, Graphic di kanan, cara beli satu tombol

1. Wadah konten sampai 1680 px dengan padding samping yang sama, paragraf tetap sekitar 60ch, grid kartu `repeat(auto-fill, minmax(320px, 1fr))`. Cek 1440, 1680, 1920.
2. Mulai 1280 px Produk dua kolom: Core di kiri, Graphic kolom sempit sticky di kanan yang bisa scroll sendiri. Di bawah 1280 Graphic turun ke bawah Core.
3. Potongan di kartu jadi radiogroup (panah, 44x44, hanya yang punya link, pertama terpilih) dengan satu tombol utama "Beli <potongan> di Shopee". Collab satu tombol gaya sama, lebih kecil.
4. Logo FLEXE dari `brand-src/tech/nvm-flexe.png`. AEZY 2 memakai logo AEZY dengan teks 2 lewat migrasi 0009 dan seed.
5. `check.sh`, satu putaran Playwright dan axe di build produksi dengan DIN, migrasi 0009 up, down, up, data uji dibersihkan.

## Pekerjaan berikutnya

- Kunci versi image `migrate/migrate` (sekarang `:latest`) di README, samakan dengan versi CLI `migrate` di laptop dev. Catatan: CLI dev mencetak `dev` pada `migrate -version` (dipasang dari source), jadi versinya perlu dipastikan dulu, misalnya dengan memasang ulang dari tag rilis.
- Evaluasi `style-src 'unsafe-inline'` di CSP (`frontend/nginx-security-headers.conf`) sebelum rilis publik.
- Domain dan DNS: lihat README bagian Rilis publik dan Riwayat domain.

## Laporan sprint

### Sprint 0

- Dibuat: file root, backend Gin dengan `/api/health`, frontend Vue + Tailwind v4, `tokens.css`, `check.sh`, `dev-db-tunnel.sh`.
- Keputusan: warna default Tailwind dikosongkan agar warna di luar SRS gagal dikompilasi. `--spacing` 8px agar utilitas tetap di grid 8px.
- Keputusan: hanya `@font-face` D-DIN regular, karena `D-DIN-Bold.ttf` tidak ada. Judul memakai weight 400.
- Keputusan: `docs/srs.txt` dibuat dengan skrip Node, karena pandoc tidak terpasang.
- Menunggu user: tidak ada.

### Sprint 1

- Dibuat: `deploy/sql/00-bootstrap.sql`, migrasi `0001_init` dan `0002_seed`, `sqlc.yaml`, query, `/api/health` dengan `pool.Ping`. Belum ada SQL yang dijalankan ke database.
- Keputusan: tambah kolom `techs.technology_label` (ada di seed, tidak di SRS 8) serta `testimonials.width` dan `height` (mencegah CLS).
- Keputusan: bootstrap juga memberi hak sequence ke `compro_app`, tanpa itu INSERT `audit_log` gagal. `schema_migrations` dicabut dari `compro_app`.
- Keputusan: BR-02 juga dijaga CHECK di database.
- Catatan: seed `on_rack` semua `false`, sesuai JSON. Tombol Shopify di Teknologi tersembunyi sampai admin mengubahnya.
- Menunggu user: jalankan bootstrap dan migrasi.

### Sprint 2

- Dibuat: endpoint publik SRS 7.4, `POST /api/inquiries` (validasi FR-42, honeypot, Idempotency-Key, rate limit, kode B2B), sitemap, robots, Cache-Control.
- Keputusan: paket baru `internal/ratelimit`, karena inquiry dan login sama-sama butuh.
- Keputusan: `org` dan `city` wajib (FR-41 tidak menandainya opsional). Kiriman ulang dengan key sama dan kiriman tidak valid tidak memakai kuota.
- Keputusan: sumber IP dibaca lewat `TRUSTED_PROXIES`, agar di balik Nginx rate limit tetap per pengunjung.
- Menunggu user: tidak ada.

### Sprint 3

- Dibuat: auth argon2id, sesi, CSRF, endpoint admin SRS 7.4, media, ekspor CSV dan XLSX, CLI `compro-admin`.
- Keputusan: WebP memakai `gen2brain/webp` (tanpa CGO). Orientasi EXIF JPEG diterapkan ke piksel sebelum metadata dibuang, agar foto ponsel tidak miring.
- Keputusan: batas 50 MP untuk gambar. Sumber yang lebih sempit dari varian tidak diperbesar.
- Keputusan: ekspor tidak memuat `ip_hash` dan `idempotency_key` (SRS 8: hash hanya untuk rate limit). Sel CSV dinetralkan dari injeksi formula. WhatsApp ditulis `="0812..."` agar nol di depan tidak hilang di Excel.
- Keputusan: CSV memakai koma + BOM. Excel berlocale Indonesia bisa jadi memakai `;`, cek saat AC-09. XLSX tidak terpengaruh.
- Keputusan: `purge-inquiries` dijalankan lewat cron (Sprint 9). `reset-password` juga mengakhiri sesi aktif.
- Menunggu user: tidak ada.

### Sprint 4

- Dibuat: `api/client.ts`, `api/types.ts`, komponen state, `useAsync`, `useHead`, `useFocusTrap`, `useReducedMotion`, `useInView`, header, footer, layout publik, router dengan meta per route, komponen dasar.
- Keputusan: helper link dan konstanta brand di `composables/site.ts`. URL Shopee, TikTok Shop, Instagram dibaca dari `VITE_*`, kosong berarti link tidak tampil.
- Keputusan: UUID memakai `crypto.getRandomValues`, karena `crypto.randomUUID` tidak ada di HTTP LAN.
- Keputusan: ikut memperbaiki Sprint 3: multipart kini diparse dengan batas ukuran sebelum `PostForm`.
- Sementara: route selain Beranda memakai `PendingPage`, diganti di Sprint 5 sampai 7.
- Menunggu user: tidak ada.

### Sprint 5

- Dibuat: `motion/KnitField.ts`, Beranda, Brand, Teknologi (index, panel sticky, accordion, filter, deep link), spec reveal di `SectionHeading`.
- Keputusan: Knit Field berhenti meminta frame saat titik sudah diam, jadi tidak ada animasi tanpa pemicu (NFR-04).
- Keputusan: `@theme static`, agar semua token tersedia sebagai variabel CSS untuk `app.css` dan kanvas.
- Temuan: `public/fonts/D-DIN.ttf` isinya WOFF2 (signature `wOF2`, 20 KB). `@font-face` memakai `format('woff2')`. Cakupan glyph perlu dilihat di Sprint 10.
- Catatan: FR-16 hanya menampilkan "2021, Bandung". SRS 8 tidak punya tabel garis waktu, jadi entri tambahan lewat data belum bisa.
- Menunggu user: tidak ada.

### Sprint 6

- Dibuat: Produk (matriks dan daftar collab), B2B (formulir dan layar sukses), Size (`useSizeRecommendation.ts`, Mode A dan B, Size marker), Kontak, Privasi, 404.
- Keputusan: tinggi tepat di batas (contoh 170) dianggap di antara dua ukuran (M dan L). Seri selisih di Mode B juga.
- Keputusan: tech tanpa fit tampil di matriks sebagai satu sel "Tanpa pilihan fit" ke `core+<tech>`. Link matriks tidak bergantung on_rack (FR-31).
- Catatan: foto collab (FR-32) belum tampil, SRS 8 tidak punya kolom gambar di `collabs`.
- Koreksi proses: commit `6612287` masuk saat `check.sh` gagal (error tipe `aria-invalid`), karena commit dirangkai setelah pipeline `tail`. Tipe diperbaiki di `bb7c02e`. Route Sprint 6 baru benar-benar tersambung di commit sesudahnya, walau pesan `bb7c02e` menyebut sudah. Commit kini mengecek exit code `check.sh`.
- Menunggu user: tidak ada.

### Sprint 7

- Dibuat: Galeri (masonry, filter, lightbox), Testimoni, login, layout admin, halaman Inquiry, Galeri, Testimoni, Size chart, Tech dan collab, `ConfirmDialog`, `useSession`, guard route admin.
- Keputusan: `/admin` membuka Inquiry dulu, karena itu pekerjaan harian admin.
- Keputusan: filter dan ringkasan Testimoni (FR-62, FR-63) sekalian dibuat di halaman ini, dihitung di sisi klien.
- Keputusan: `PendingPage` dihapus, semua route sudah tersambung ke halaman asli.
- Menunggu user: tidak ada.

### Sprint 8

- Dibuat: `motion/FabricProbe.ts` dan tampilannya, ticker dengan tombol jeda, `entry-server.ts` + `scripts/prerender.mjs`, audit log (`GET /api/admin/audit-log`, halaman admin).
- Keputusan: Fabric Probe diputar sekali lewat tombol, bukan berulang, sesuai NFR-04. Tech dengan kebutuhan hot memakai varian hot.
- Keputusan: bagian berbasis data di HTML prerender tampil sebagai skeleton, karena API tidak tersedia saat build. Teks statis dan meta tetap ada di HTML.
- Keputusan: Nginx memakai `spa.html` (tanpa markup) untuk `/admin` dan alamat lain, agar tidak terjadi hydration mismatch.
- Belum diverifikasi: `npm run build` dan prerender belum pernah dijalankan, karena `check.sh` tidak memuat build. Pertama dijalankan di Sprint 10.
- Menunggu user: tidak ada.

### Sprint 9

- Dibuat: `backend/Dockerfile`, `frontend/Dockerfile`, `nginx.conf`, `deploy/docker-compose.yml`, `deploy/.env.example`, `deploy/backup.sh`, langkah deploy di README.
- Keputusan: `TRUSTED_PROXIES` diisi subnet jaringan compose, dan Nginx menimpa `X-Forwarded-For`, agar rate limit per pengunjung dan IP tidak bisa dipalsukan.
- Keputusan: header keamanan halaman dipasang di Nginx lewat file include, karena `add_header` per location memutus pewarisan dari server.
- Keputusan: `client_max_body_size 10m`. Backend memakai `read_only`, `cap_drop: ALL`, media di-chown ke uid 65532.
- Belum diverifikasi: image Docker, `nginx.conf`, compose, dan `backup.sh` belum pernah dijalankan.
- Menunggu user: nilai `PG_NETWORK` dan `PG_CONTAINER` dari VM, lalu deploy.

### Sprint 10

- Hasil: build + prerender lolos, `go test` dan Vitest lolos, curl API 155/155, Playwright 65/65 di dev dan di build produksi (Chrome), Lighthouse mobile Beranda 100/100 tiga kali.
- Diperbaiki: scroll horizontal Produk dan Size, target di bawah 44 px, nama aksesibel, CSV satu kolom di Excel, posisi deep link dan panel Teknologi, tabel Size di 1024, tombol header, `color-scheme`, state kosong Teknologi dan Lab index, location `/brand/` di Nginx.
- Keputusan: CSV memakai BOM + `;`. Excel berpemisah koma memakai XLSX. `sep=` ditolak karena merusak huruf beraksen (diuji di Excel 16).
- Keputusan: `check.sh` ikut menjalankan Vitest. `e2e/serve-dist.mjs` meniru `nginx.conf` untuk menguji build produksi tanpa Docker.
- Belum diverifikasi: image Docker, `nginx.conf` asli, compose, `backup.sh` (dicek saat deploy di VM), Firefox, Safari, perangkat fisik, dan `90-cleanup-test-data.sql`.
- Menunggu user: jalankan cleanup SQL, lalu deploy.

#### Delivery Gate

| Poin AntiSlop | Hasil | Bukti |
|---|---|---|
| Tanpa em dash | PASS | Pindai 41 berkas teks `dist`, 112 berkas sumber, dan pesan commit: 0 temuan |
| Tanpa emoji | PASS | Pindai rentang Unicode emoji pada `dist` dan sumber: 0 temuan |
| Target sentuh 44 px | PASS | `smallTargets` di 17 halaman, 5 lebar: 0 temuan. Link di dalam kalimat dikecualikan seperti WCAG 2.5.8 |
| Tanpa scroll horizontal dari 320 | PASS | `scrollWidth` di 5 lebar, publik dan admin: 0 |
| Fokus terlihat | PASS | Outline 2px signal dicek per Tab. Satu-satunya `outline: none` untuk kontainer `tabindex="-1"` yang difokuskan kode, bukan kontrol |
| Keyboard penuh | PASS | Skip link, menu, panel Teknologi, tab Size, formulir B2B, lightbox, dialog, login admin diselesaikan dengan keyboard |
| State loading, kosong, error | PASS | Semua halaman data memuat ketiganya. Skeleton, kosong, dan Coba lagi diuji di 6 route publik |
| CTA spesifik | PASS | Grep Get Started, Learn More, Selengkapnya, Submit: 0 temuan |
| Hover punya padanan tap | PASS | Hover hanya di `@media (hover: hover)` dan tiap aturan punya `:active` (tinjauan kode, bukan uji otomatis) |
| Komentar kode | PASS | Grep TODO, FIXME, banner, label CAPS: 0 temuan nyata (tinjauan otomatis, kualitas isi tidak diukur) |
| Satu motif, warna, gerak | PASS | Warna di luar token tidak ada di sumber. Glow, shadow, gradien neon: 0 temuan. Hanya ticker yang berjalan saat diam |

### Sprint 12

- Dibuat: token semantik dua tema (terang default), `useTheme` + `ThemeToggle` di header publik dan admin, skrip anti-kedip dengan hash di CSP, `BrandLogo`, `motion/theme.ts` (Knit Field dan Fabric Probe menggambar ulang saat tema berganti).
- Keputusan: utilitas Tailwind memakai `@theme inline`, jadi kelas seperti `bg-surface` langsung merujuk `var(--surface)`. `void` dan `bone` berganti nama jadi `bg` dan `fg` (`bg-bg`, `text-fg`).
- Keputusan: `nvm-logo.png` (bukan webp) ternyata putih murni di atas transparan. Logo dipakai sebagai CSS mask yang diisi `--fg`, jadi bentuknya utuh dan warnanya ikut tema tanpa filter invert atau salinan yang diwarnai ulang.
- Keputusan: `prerender.mjs` menghitung sha256 setiap skrip inline dan menggagalkan build bila hash tidak ada di `nginx-security-headers.conf`. Build sekali dijalankan untuk memastikan ini, tanpa server atau browser.
- Catatan: favicon masih logo putih, sehingga hampir tak terlihat di tab browser bertema terang.
- Menunggu user: file logo resmi versi gelap atau SVG satu warna (untuk favicon dan pengganti mask).

### Sprint 13

- Dibuat: `src/i18n` (`id.ts` sumber tipe, `en.ts` bertipe `Messages`, `useI18n`, `localePath`, `apiErrorText`), route `/en` dari satu daftar halaman, `LangToggle` (menjaga path, query, dan hash), `routeHead` untuk canonical, hreflang id/en/x-default, `og:locale`, `html lang`. Prerender 20 halaman. Sitemap backend memuat kedua bahasa dengan `xhtml:link`.
- Keputusan: slug path sama di dua bahasa (`/en/teknologi`, contoh di FR-110). Halaman diberi key bahasa di `PublicLayout`, agar ganti bahasa memuat ulang data.
- Keputusan: slogan brand (Fabric first., Engineered to perfection., The Lab), nama tech, fit, Wholesale, Collaboration, dan On the rack tidak diterjemahkan. Validasi formulir mengembalikan kunci kamus, error API dan field dari backend ditampilkan lewat kode (FR-116). Admin tetap memakai teks backend.
- Keputusan: `docs/terjemahan.md` dibuat otomatis oleh `frontend/scripts/terjemahan.mjs` dari kamus, dan `check.sh` gagal bila file itu tertinggal. Bisa dibuat dari Sprint 13 karena teks UI sudah diterjemahkan sekarang.
- Keputusan: `VITE_PUBLIC_BASE_URL` (dari `PUBLIC_BASE_URL` di compose) membuat canonical dan hreflang absolut. Tanpa itu, misalnya di laptop dev, URL tetap relatif.
- Catatan: teks tech (tagline, sub, deskripsi, chip) masih Inggris di kedua bahasa sampai Sprint 14.
- Menunggu user: cek isi `docs/terjemahan.md`.

### Sprint 14

- Dibuat: migrasi `0003_i18n` (tabel `tech_i18n`, `gallery_items.alt_en` dan `caption_en`, `testimonials.lang`), seed `techs_id.json`, query `ListTechsByLang`, `GET /api/techs?lang` dan `/api/gallery?lang`, kolom baru di admin Galeri dan Testimoni, atribut `lang` pada transkrip.
- Keputusan: migrasi aman untuk produksi. Tidak ada yang dihapus. Baris `en` disalin dari kolom `techs`, baris `id` hanya untuk tech yang masih ada (JOIN), dan semua INSERT memakai `ON CONFLICT DO NOTHING`. Kolom baru punya default. Belum dijalankan ke database mana pun.
- Keputusan: kolom tech di `techs` tetap ada sebagai cadangan, query memakai COALESCE. `?lang` kosong berarti `id`, nilai lain ditolak 400. Hak `compro_app` atas `tech_i18n` datang dari default privileges di bootstrap.
- Keputusan: admin belum bisa mengubah teks tech per bahasa. SRS tidak meminta editor, jadi perubahan teks tech lewat migrasi seperti seed.
- Koreksi proses: laporan ini sempat ter-commit rusak di `b68261a`, karena backtick di string shell ikut dijalankan. Salah satunya `migrate up` tanpa `-database`, yang hanya mencetak bantuan, jadi tidak ada migrasi yang berjalan.
- Menunggu user: cek terjemahan tech di `docs/terjemahan.md` (bagian tech (seed)), lalu `migrate up` di VM saat Sprint 17.

### Sprint 15

- Dibuat: `motion/Swatch.ts` + `SwatchView` (panel Teknologi dengan Re-weave 400 ms, baris tech di Produk, strip 11 swatch di Beranda), `SizeRuler` di Size (jarum ke tinggi badan di Mode A, lebar kaos di Mode B), utilitas `.measure-grid` di hero dan ruler.
- Keputusan: kerapatan dari generasi, pola dari kebutuhan (hot berpori dengan aliran udara, shape berusuk kaku, move bergelombang melar 4 arah, soft simpul mengembang, cold lapisan belakang, layer cangkang). Variasi kecil dari hash key agar CURFLEX dan FLEXE, serta PUFFMAX dan MELTWRAP, tetap berbeda.
- Keputusan: swatch menggambar satu frame diam. Peragaan hanya sekali saat hover atau fokus pada link atau baris pembungkusnya (`data-swatch-host`). Berhenti di luar viewport dan saat tab tersembunyi, diam saat reduced motion, dan menggambar ulang saat tema berganti. Semua swatch diberi label "Ilustrasi, bukan hasil uji".
- Keputusan: ruler disembunyikan dari pembaca layar, karena nilainya sudah ada di input. Size marker menunggu 400 ms sampai jarum tiba, tanpa jeda saat reduced motion.
- Catatan: build dan prerender 20 halaman lolos. Perbedaan visual 11 swatch, kontras, dan Lighthouse baru dicek di Sprint 16 (AC-22, AC-23).
- Menunggu user: tidak ada.

### Sprint 16

- Hasil: build dan prerender 20 halaman lolos. `go test` dan Vitest lolos (Vitest 50). curl API 196/196 terhadap `nvm_compro_test`. Playwright di dev: 105 lolos, 23 dilewati karena hanya berlaku di build produksi. Di build produksi: 128/128. Lighthouse mobile Beranda ID dan EN, tema terang, tiga kali masing-masing: 100/100/100/100 (LCP 0,8 s, CLS 0, TBT 0 ms).
- Migrasi 0003 di `nvm_compro_test` (dicek read-only): `tech_i18n` 22 baris (en 11, id 11), baris en sama dengan kolom `techs`, kolom baru punya default, `compro_app` bisa SELECT dan INSERT.
- AC-20: `darkTheme` dihapus sementara dari `en.ts`, `vue-tsc` gagal dengan TS2741, file dipulihkan tanpa diff. Ditambah test Vitest kunci kamus sama dan tanpa teks kosong.
- Diperbaiki: nama aksesibel tombol ID / EN tidak memuat teks yang terlihat (axe label-content-name-mismatch di semua halaman). Peragaan swatch berakhir dengan partikel udara tersisa, bukan frame diam.
- Disesuaikan: test lama untuk teks Indonesia baru, cincin fokus `--signal` tema aktif, `color-scheme` terang default, pola route dengan `?lang`, label admin yang kini ambigu.
- Keputusan: `swatchPattern` dipisah dari kanvas agar 11 pola bisa diuji di Vitest. Perbedaan pikselnya diuji di Playwright pada kedua tema.
- Keputusan: test storage diblokir hanya dinilai di build produksi, karena klien dev Vite ikut membaca localStorage dan memunculkan error yang tidak ada di situs.
- Temuan: tanpa `VITE_PUBLIC_BASE_URL`, canonical dan hreflang relatif sehingga SEO Lighthouse 83. Dengan variabel itu (diwajibkan compose di VM) SEO 100. Test AC-21 menerima keduanya.
- Belum diverifikasi: image Docker dan Nginx asli untuk v1.2 (Sprint 17), Firefox, Safari, perangkat fisik.
- Menunggu user: cek `docs/terjemahan.md`, logo resmi versi gelap atau SVG (favicon), lalu deploy Sprint 17.

#### Delivery Gate v1.2

| Poin AntiSlop | Hasil | Bukti |
|---|---|---|
| Tanpa em dash | PASS | Pindai `dist`, sumber, dokumen, dan pesan commit sejak Sprint 12: 0 temuan |
| Tanpa emoji | PASS | Pindai rentang Unicode emoji di 176 berkas: 0 temuan |
| Target sentuh 44 px | PASS | `smallTargets` di 11 halaman publik ID, 11 EN (320 dan 1440), 6 admin, 5 lebar, 2 tema: 0 temuan |
| Tanpa scroll horizontal dari 320 | PASS | `scrollWidth` di set yang sama: 0 |
| Fokus terlihat | PASS | Outline 2px `--signal` tema aktif dicek per Tab di Beranda dan formulir B2B |
| Keyboard penuh | PASS | Skip link, menu, tombol tema dan bahasa, panel Teknologi, tab Size, formulir B2B, lightbox, dialog, login admin |
| State loading, kosong, error | PASS | Termasuk strip swatch Beranda. Error dari kode diuji di ID dan EN (FR-116) |
| CTA spesifik | PASS | Grep Get Started, Learn More, Selengkapnya, Read more, Submit: 0 temuan |
| Hover punya padanan tap | PASS | Aturan hover baru (swatch, tombol) ada di `@media (hover: hover)` dengan `:active` (tinjauan kode) |
| Komentar kode | PASS | Grep TODO, FIXME, banner, label CAPS: 0 temuan (kualitas isi tidak diukur) |
| Warna, motif, gerak | PASS | Hex di luar `tokens.css` hanya dua nilai `--bg` di skrip anti-kedip. `#FF5A36` di tema terang: 0 elemen di 17 halaman. Shadow, blur, glow: 0. Gradien hanya pola rajut dan grid ukur. Swatch, ruler, dan kanvas diam saat reduced motion |
| Axe dan kontras dua tema (AC-18) | PASS | Axe wcag2a sampai wcag22aa termasuk color-contrast: 0 pelanggaran di semua kombinasi di atas |

### Sprint 17

Dikerjakan user di `nvm-server`, laporan dicatat dari keterangan user.

- Backup manual sebelum deploy: `db-20261102-091358.dump`, OK.
- `git pull` ke `cc52692`. Perubahan di `deploy/` hanya `VITE_PUBLIC_BASE_URL` dari `PUBLIC_BASE_URL`, `deploy/.env` tidak diubah.
- Migrasi `0003` ke `nvm_compro` lewat container `migrate/migrate`: `3/u i18n`, versi 3, dirty false. `tech_i18n` en 11, id 11. Status on_rack yang diatur tim (aezy, aezy-cotton) tidak berubah.
- `docker compose up -d --build`: pengaman binary statis lolos, health ok, `/teknologi` dan `/en/teknologi` 200, canonical dan hreflang memakai URL penuh, `/api/techs?lang=id` mengembalikan teks Indonesia, CSP memuat hash skrip anti-kedip.
- Cek browser: belum dilaporkan.

### Sprint 18

- Dibuat: migrasi `0004_site_settings`, `gate.go` (cache memori, fail closed bila setting tidak terbaca), `GET /api/gate`, `GET /api/admin/settings`, `PUT /api/admin/settings/password-gate`, robots dan sitemap mengikuti gate, `nginx.conf` dengan `auth_request`, `PasswordPage`, `safeNext`, `AdminSettings`, gate di `serve-dist.mjs`. Strip swatch Beranda dihapus, cangkang ANTSHELL kini bergaris.
- Keputusan: Nginx menyajikan halaman password langsung di alamat yang terkunci (status 401, bahasa dari awalan `/en`). `main.ts` mengganti alamat menjadi `/password?next=...` sebelum router jalan, agar hydration cocok, lalu login memuat ulang halaman tujuan.
- Keputusan: API publik yang terkunci menjawab JSON 401 `UNAUTHORIZED`, bukan HTML. Header no-store dan noindex untuk API dipasang backend, untuk HTML oleh Nginx lewat header `X-Gate` dari `/api/gate`, jadi pengunjung yang sudah login pun tidak membuat versi terbuka masuk cache.
- Keputusan: subrequest gate memakai `proxy_method GET`, karena tanpa itu POST inquiry akan mengirim POST ke `/api/gate`.
- Keputusan: `newServer` dan `routes` dipisah dari `NewRouter`, dan pencarian sesi bisa diganti, agar gate diuji tanpa database.
- Hasil: `go test` lolos (gate 5 kombinasi, fail closed, perubahan seketika, PUT butuh sesi dan CSRF, robots dan sitemap, header, migrasi 0004). Vitest lolos, termasuk 30 kasus `safeNext`. `check.sh` dan build 22 halaman lolos. Playwright di dev: 117 lolos, 27 dilewati karena khusus build produksi. Di build produksi lewat `serve-dist` yang meniru gate Nginx: 144/144.
- Diperbaiki saat pengujian: `safeNext` meloloskan bentuk ter-encode (`/%5Cevil.com`, `/%2F%2Fevil.com`, encode ganda, tab dan null ter-encode); kini setiap lapis decoding diperiksa. `check.sh` memastikan subrequest gate tanpa body. `serve-dist` tidak lagi mati saat backend putus di tengah respons.
- Catatan: run produksi pertama gagal karena timeout, saat ping database lewat tunnel mencapai batas 3 detik. Setelah tunnel direstart (health 8 sampai 149 ms) semua lolos. `scripts/dev-db-tunnel.sh` kini memakai ServerAliveInterval, ServerAliveCountMax, dan ExitOnForwardFailure, agar tunnel yang putus langsung berhenti.
- Belum diverifikasi: Nginx asli (binary tidak bisa dipakai di PC ini). Perintah curl untuk VM ada di README bagian Halaman password, termasuk POST inquiry saat gate aktif dan mati.
- Menunggu user: deploy produksi sesuai README bagian Halaman password, lalu curl di VM. Setelah migrasi 0004 situs langsung terkunci sampai dimatikan di `/admin/pengaturan`.

### Sprint 19

- Dibuat: migrasi `0005_shopee_links` (`tech_links`, `collabs.url`, `techs.visible`, MELTWRAP tersembunyi, 21 link awal dari `seed/tech_links.json`), validasi `ValidateShopeeURL` di backend dan `shopeeUrlError` di frontend, `PATCH /api/admin/techs/:key` menerima `on_rack`, `visible`, `links` dalam satu transaksi, `PATCH /api/admin/collabs/:key` menerima `available` dan `url`, `ExternalLink`, matriks Produk dan link per fit di Teknologi, halaman admin Tech dan collab yang baru.
- Keputusan: link tanpa fit hanya untuk tech yang memang tidak punya fit. Tech dengan fit mendapat satu kolom per fit.
- Keputusan: link beli tampil berdasarkan ada tidaknya link, tidak lagi menunggu status on the rack. Status tetap tampil sebagai label.
- Keputusan: tautan "Lihat semua Core" dan "Lihat semua Graphic" dihapus karena Shopee tidak punya halaman koleksi untuk keduanya. Toko Shopee ada di hero dan footer.
- Keputusan: `VITE_SHOPEE_URL` kosong jatuh ke `https://shopee.co.id/novoidminds`, agar tombol hero tidak hilang.
- Keputusan: jumlah material system di meta Beranda dan Teknologi serta CTA dihitung dari `/api/lab-stats` (tech yang tampil). HTML prerender memakai kalimat tanpa angka ("Lihat semua material system"), karena build tidak bisa tahu jumlah yang nanti diubah admin. Kalimat "dari AEZY sampai ..." dihapus.
- Hasil: `go test` lolos (validasi URL 26 kasus, link per fit, PATCH collab menolak link asing tanpa database, migrasi 0005). Vitest lolos (26 kasus URL). `check.sh` dan build 22 halaman lolos, `dist` tanpa kata shopify. Playwright di `nvm_compro_test`: dev 137 lolos, 29 dilewati karena khusus build produksi. Build produksi lewat `serve-dist`: 166/166.
- Diperbaiki saat pengujian: client membawa setiap 401 ke login admin, termasuk 401 API publik saat situs terkunci, sehingga halaman password berpindah ke `/admin/login`. Kini hanya 401 dari `/api/admin/*`. Test admin memakai selector per baris karena tombol "Simpan link" ikut memuat nama tech.
- Menunggu user: deploy produksi (backup, migrasi 0005 ke `nvm_compro`, compose up --build), lalu isi link koleksi collab di `/admin/katalog`.

### Sprint 20

- Dibuat: `docs/openapi.yaml` (40 operasi), `openapi_test.go` (validitas spec, kesamaan route dua arah, validasi respons, docs 404 di release), Swagger UI dari `docs/swagger-ui/` (swagger-ui-dist 5.34.0) lewat `DOCS_DIR`, `GIN_MODE: release` tertulis di compose.
- Keputusan: validasi respons memakai `DBTX` palsu berisi seed, sehingga handler publik, inquiry (termasuk 429), dan admin diuji tanpa database. Router di test gate, rules, dan Shopee kini juga memvalidasi setiap respons terhadap spec.
- Keputusan: spec dan aset Swagger dibaca dari disk, bukan di-embed, agar tidak ikut binary dan image produksi. CSP longgar (`script-src 'self'`, `style-src 'unsafe-inline'`) hanya di route docs.
- Keputusan: kin-openapi v0.152.0 (dukung 3.1 dan JSON Schema 2020-12) hanya dipakai test. Contoh di spec ikut divalidasi, jadi contoh yang tidak cocok skema membuat test gagal.
- Tidak perlu deploy: produksi berjalan release, `/api/docs` tetap 404.

### Sprint 21

- Dibuat: 15 dari 16 temuan `docs/audit-sprint21.md` (14 batal karena FR-42 sudah memenuhi WCAG). Batas body JSON seragam: 9 route menjawab 413 VALIDATION, tercatat di `docs/openapi.yaml` dan diuji `TestJSONBodyTooLarge`. Upload multipart tetap 400 dengan field `image`.
- Dibuat: `cursor: pointer` di base layer, ukuran gambar lightbox, `formatDateTime` dan `useDeleteConfirm` untuk admin, helper `axeViolations` untuk e2e, langkah berikutnya di 5 state kosong, CLAUDE.md diperbarui. Dihapus: query `ListTechs`, 2 test ganda, 4 tes axe `/produk` ganda, fallback `terjemahan.mjs`, kunci `tech.lead`, `docs/design-system/`.
- Keputusan: domain tidak disentuh. Satu cacat dari revisi ikut diperbaiki: pesan WhatsApp Size tanpa tech berakhir " .".
- Hasil: Playwright dev 133 lolos (29 khusus produksi), produksi 162/162. Lighthouse mobile build lokal, Beranda ID dan EN tiga kali: performa 99, aksesibilitas 100, best practices 100, SEO 83 (canonical relatif tanpa `VITE_PUBLIC_BASE_URL`, sama seperti Sprint 16).
- Audit UX untuk Sprint 22 di `docs/audit-sprint22.md` (12 temuan, 80 screenshot di `docs/audit-sprint22/`), belum dikerjakan.

### Sprint 22

- Dibuat: daftar per tech di Produk di bawah 1024 px (fit tanpa link tetap tampil "Belum ada link"), kolom ukuran Size menempel dengan petunjuk geser, petunjuk Size tanpa kata arah, hasil Size digulir ke layar setelah isian selesai (`enterkeyhint="done"`, `aria-live`, fokus tetap di isian), catatan asli toko di `<details>`, hero Beranda `min(60svh, 520px)` di bawah 768 px, checkbox tech B2B `auto-fit`, menu admin dilipat di bawah 1024 px, kartu inquiry di bawah 768 px, lompatan ke tech di Katalog, judul kolom tabel 15 px huruf biasa.
- Ditunda: temuan 9 (pagination Inquiry dan Log audit) karena butuh perubahan API.
- Keputusan: catatan asli toko dilipat di kedua bahasa, karena di versi EN isinya juga mengulang baris kamus. Teks baru hanya `size.scrollHint` dan `size.storeNote`, teks `size.prompt` ID disejajarkan dengan EN.
- Diperbaiki dari `/ponytail-review`: setelah memilih halaman dari menu admin di HP, fokus pindah ke `#admin-main`, tidak hilang ke body.
- Test: `e2e/sprint22.spec.ts` (7 tes). Helper login menunggu 15 detik karena verifikasi argon2 lambat saat mesin sibuk. Backend tidak berubah, deploy cukup build frontend.

### Sprint 23

- Dibuat: migrasi 0006 (up dan down), seed `genders`, query sqlc dengan filter gender, `store.go` (saklar, host, pengaturan, jumlah link Shopify kosong), validasi Shopify dengan aturan Shopee, `BuyLinks` dan `NewCollab` untuk fallback, OpenAPI, bootstrap dengan variabel `db`, README bagian dev lokal.
- Keputusan: cache publik tiga endpoint jadi `no-cache` tanpa mesin invalidasi, karena beban compro kecil dan hasilnya langsung segar (FR-157). Lab index dengan gender tetap menghitung tech tampil saja.
- Keputusan: `links` di PATCH tech mengganti link kedua kanal sekaligus, field error Shopify memakai kunci `links_shopify`. Admin collabs memakai skema sendiri (`AdminCollab`) dengan kedua link.
- Menunggu: login `compro_app` dan `compro_migrator` ke `127.0.0.1:5432/nvm_compro_test` ditolak, jadi uji migrasi 0006 up, down, up (AC-33) belum dijalankan.

### Sprint 24

- Dibuat: `composables/productPicker.ts` dengan Vitest, halaman Produk pemilih bertingkat, kelas `.choice` bersama, filter gender di Teknologi, Beranda, Size, label kanal di Teknologi, Produk, Size.
- Keputusan: kunci query `tech` dipakai juga untuk collab di lini Graphic, nilai `cut` memakai bentuk handle (`mini-fitted`). Link Size lama tanpa `g` mengambil gender dari tech di query.
- Keputusan: kalimat lead Produk memakai kanal dari link yang dikembalikan API, karena saklar tidak dikirim terpisah.

### Sprint 25

- Dibuat: copy D-03 hilang dari kamus, footer, JSON-LD, Brand, Beranda, dan `docs/terjemahan.md`. Judul Teknologi memakai judul meta "Teknologi" dan "Technology". Admin Pengaturan dan Katalog sesuai FR-155, FR-147, FR-156.
- Keputusan: paragraf "Performa dulu, baru bentuk" pindah ke section pertama Brand tanpa judul slogan. Tombol hero "Belanja di Shopee" tetap ke toko Shopee, karena domain toko Shopify belum dikirim ke frontend.

### Sprint 26

- Hasil: `check.sh` lolos (go test, Vitest 126 tes, lint, tipe), build produksi bersih, AC-24 grep kosong di `dist` (prerender kedua bahasa ada di sana, `dist-ssr` dihapus oleh `prerender.mjs`).
- Dibuat: test Go baru untuk saklar dan fallback, cache, CSRF, audit, migrasi 0006, gender, host. `e2e/v13.spec.ts` (AC-24 sampai AC-31, keyboard pemilih, filter gender), spec lama disesuaikan dengan pemilih dan istilah Cut.
- D-02: tombol hero Beranda dan tombol Galeri ikut saklar lewat `GET /api/store` (`channel`, `url`: null untuk Shopee, `https://<shopify_host>` untuk Shopify), `no-cache`, tercatat di OpenAPI, diuji `TestStoreLinkFollowsSwitch`. Frontend memakai `VITE_SHOPEE_URL` untuk Shopee dan label FR-154. Menggantikan keputusan hero di Sprint 25.
- AC-33: migrasi 0006 up, down, up di `nvm_compro_test` berisi data. Hash 21 link Shopee dan hash `on_rack`/`visible` techs sama di keempat titik, kolom baru muncul dan hilang sesuai arah, versi akhir 6.
- Playwright lokal saja: dev 150 lolos (30 khusus produksi dilewati), build produksi 180/180. Pembersihan `90-cleanup-test-data.sql`: semua kolom cek 0.
- Bentol aplikasi yang diperbaiki: (1) query tidak valid seperti `g=kids` tidak dibersihkan, watch kini membandingkan query mentah dan jalan lagi setelah daftar dimuat; (2) axe `label-content-name-mismatch` di tombol jejak, `aria-label` diganti teks sr-only setelah teks terlihat; (3) hydration mismatch di `/produk` dan `/size` build produksi, query baru dibaca setelah mount.
- Test yang dibetulkan (selector, bukan assertion): dialog memakai `alertdialog`, nama tombol jejak dengan regex spasi, AC-24 hanya memindai `dist`.

Delivery Gate anti-slop Sprint 26:

| Poin | Hasil | Bukti |
|---|---|---|
| R-02 em dash, emoji | PASS | Pindai 57 file yang berubah: 0 temuan |
| R-17, R-36, R-38, FR-164 fakta baru | PASS | Tidak ada angka, tahun, alamat, atau klaim baru. Teks baru hanya label pemilih, kanal, dan gender |
| AC-24 copy D-03 | PASS | grep "Fabric first", "Bandung", "2021", "Alphas", "Angels" di `dist` (termasuk prerender kedua bahasa): 0 file, test AC-24 lolos |
| R-25 kontras, R-29 warna | PASS | Komponen baru hanya memakai token. Pindai hex dan rgb di `frontend/src` selain `tokens.css`: 0 |
| R-39 semantik | PASS | Pilihan berupa `button` dengan `aria-pressed`, jejak pilihan di `nav` berlabel, link beli diawali teks yang terlihat (cek kode) |
| R-27 state | PASS | Pemilih, Size, dan Lab index memakai loading, kosong, dan error dari `components/state/` |
| R-19 gerak | PASS | Transisi 160 ms hanya di baris pilihan, `transition: none` saat reduced motion |
| R-03 mobile, R-32 keyboard, R-34 dua tema, AC-30, AC-31 | PASS | `e2e/v13.spec.ts` lolos di dev dan build produksi: lebar 320, 375, 768, 1024, 1440, tema light dan dark, ID dan EN, overflow horizontal 0, target di bawah 44 px 0, axe 0 pelanggaran, Tab lalu Enter dan Space di pemilih |
| R-35 dijalankan dan diklik | PASS | Playwright mengeklik pemilih, saklar admin (AC-27 sampai AC-29), dan tombol beli di server dev dan build produksi lokal |

### Sprint 28

- Dibuat: Produk sebagai landing (FR-142 v1.3.1). Core berupa kartu per tech (swatch, nama ke Lab, label gender, tagline, potongan dengan tombol beli per kanal atau "Belum ada link beli"), satu kolom di HP, dua kolom mulai 768 px. Graphic berupa daftar collab dengan label gender, Coming soon, atau tombol beli. Setiap item `article` ber-id `produk-<key>`.
- Link lama: `?tech=` dibaca setelah data tampil lalu `scrollIntoView`, query tidak pernah dirender, jadi prerender dan render pertama tetap sama. Key yang tidak ada atau `g=kids` membuka halaman di atas tanpa error.
- Dihapus: `productPicker.ts` dan test-nya (13 tes Vitest), CSS pemilih di `ProductPage.vue`, kunci kamus `levels`, `choose`, `trail`, `change`, `loading`, `empty`, `emptyBody`, `back`, `others`. `GENDERS` dan `isGender` pindah ke `composables/site.ts` (Teknologi, Beranda, Size, Katalog hanya ganti baris import). Kelas `.choice` di `app.css` tetap karena dipakai filter gender.
- Keputusan: `docs/SRS-NVM-CompanyProfile-v1.3.docx` di repo masih teks 1.3 (FR-142 pemilih), jadi AC-25 dan AC-26 baru ditulis dari instruksi sprint: AC-25 semua tech dan collab tampil sekaligus dengan label gender, AC-26 `?tech=` menggulir ke item, query lain diabaikan. Deskripsi meta Produk ditulis ulang tanpa pemilih, kunci baru `techLoading`, `techEmpty`, `collabLoading`, `collabEmpty` memakai teks v1.2.
- Test: spec lama disesuaikan ke `getByRole('article', { name })`. Test hover swatch kini mengambil frame diam setelah satu peragaan, karena kanvas sebesar ini mulai di GPU dan pembacaan pertama memindahnya ke CPU dengan antialias sedikit berbeda (dibuktikan dengan probe, bukan bentol aplikasi).
- Hasil: `check.sh` lolos (Vitest 113), build bersih, Playwright dev 149 lolos (30 khusus produksi), build produksi 179/179 (lebar 320 sampai 1440, dua tema, dua bahasa, axe 0, target 44 px). Pembersihan data uji: semua kolom cek 0.

### Sprint 29

- FR-165: `techName()` dihapus (nilainya sama dengan nama), semua pemanggil memakai `tech.name`. OpenAPI dan CLAUDE.md diperbarui. Kamus, meta, JSON-LD, prerender, dan `docs/terjemahan.md` sudah tanpa simbol. AC-24 kini juga mencari simbol itu (huruf, escape \u2122, entitas) di `dist`.
- FR-166: file mentah dari toko dipindah ke `frontend/brand-src/tech/` (tidak ikut dist). `node scripts/tech-logos.mjs` memangkas tepi kosong dan menulis `public/brand/tech/<key>.png` setinggi 160 px (6 file, 5 sampai 25 KB). Rasio lebar per key ada di konstanta `TECH_LOGOS` di `TechMark.vue`, jadi tech lain tidak pernah meminta file.
- `TechMark`: span mask ber-`aria-hidden` plus nama `sr-only`, tinggi 1.5rem di daftar dan `clamp(2rem, ..., 3rem)` di judul detail, lebar dari aspect-ratio. Tanpa logo: teks nama seperti sebelumnya. Dropdown, admin, ticker, dan label tombol beli tetap teks.
- Keputusan: Lab index Beranda hanya menampilkan angka (jumlah system dan on rack), tanpa nama tech, jadi tidak ada yang diganti logo di sana. Forced-colors memakai `CanvasText` seperti BrandLogo, karena `currentColor` setelah `forced-color-adjust: none` memakai warna tema dan hilang di Canvas (tertangkap test).
- Migrasi 0007: up dan down satu `UPDATE` bersyarat. Diuji di `nvm_compro_test`: up, down, up, dan nilai admin `{men,women}` tidak berubah oleh up maupun down. `TestMigration0007` dan cek seed di `TestMigration0006` ikut. Cek akhir `90-cleanup-test-data.sql` kini mengharapkan FLEXE `{women}`.
- Test: selector e2e tanpa simbol, ekspektasi gender Women menjadi CURFLEX, THERCO, FLEXE (03 cocok, Size 3 tech), AC-29 kini mencentang Men pada FLEXE. Test baru: logo dan nama terbaca, 6 file ada, kotak tetap saat file ditahan, forced-colors di dua tema.
- Hasil: `check.sh` lolos (Vitest 112), build bersih, Playwright dev 153 lolos (30 khusus produksi), build produksi 183/183. Pembersihan data uji: semua kolom cek 0.

### Sprint 30

- Data: migrasi 0008 dibuat dari seed (`techs.json` untuk kolom umum dan teks EN, `techs_id.json` untuk teks ID), jadi seed tetap sumber tunggal. Kolom bahasa-netral di `techs`, badge dan keunggulan per bahasa di `tech_i18n`. jsonb diberi CHECK bentuk dasar (objek, tipe, skor 1 sampai 5), angka atau skor tanpa pembanding ditolak database. Down mengembalikan teks, kebutuhan, dan teknologi ke isi seed commit 1f37bde, lalu menghapus kolom. Diuji di `nvm_compro_test`: up, down, up, hash on_rack, visible, genders, fits, dan tech_links sama di semua langkah.
- Keputusan: `fits` (tombol beli dan size chart) tidak diubah karena link beli tidak boleh berubah. Potongan toko masuk kolom baru `cuts` dan tampil di spesifikasi. AEZY COTTON tanpa potongan toko, jadi baris itu tidak tampil (15.11.3 no. 8). Teks EN memakai teks ID toko kecuali label angka (FR-167). Label Your day EN dan kalimat usulan EN adalah terjemahan baru di kamus. `sub` dan `chips` lama tidak tampil lagi, kolomnya tetap. Status draft disaring di query publik dan hitungan Lab.
- sqlc: override jsonb ke `json.RawMessage`, supaya API mengirim JSON, bukan base64. OpenAPI: skema Tech dan contoh `/api/techs` diperbarui (tervalidasi test).
- Frontend: `TechMark` kini menerima tech, memasang `--tech-light` dan `--tech-dark`, logo AEZY dan FORMLOCK dipakai ulang dengan teks tambahan COTTON dan 2. `TechFigures` (angka plus kalimat pembanding, limit 1 di Produk) dan `ScoreDots` (titik plus "n dari 5"). Panel Teknologi urut FR-174, swatch dan peraga kain tetap (SRS 14.5). `cold` diganti `wind` di swatch dan peraga.
- Beranda dan Brand: copy tidak diganti. Teks toko yang lebih baru memuat tahun (sejak 2021), dan copy sekarang sudah berasal dari toko (FR-175 boleh, bukan wajib).
- Font: DIN 300, 400, 500, 700 (woff2) di depan D-DIN. h1, h2, tombol, pilihan, dan navigasi 500. `frontend/public/fonts/din/` di `.gitignore`, Dockerfile dan `.dockerignore` tidak membuangnya. README langkah 5 Deploy LAN: salin empat woff2 saja, karena isi folder ikut tersaji publik. Vite dev dan `e2e/serve-dist.mjs` kini memberi 404 untuk font yang tidak ada (sama dengan nginx), dan 404 file DIN tidak dihitung sebagai error konsol.
- Test: `e2e/lab.spec.ts` (AC-34 semua angka dan skor dibandingkan dengan seed di panel dan kartu, dua bahasa; AC-35 warna tech dua tema plus axe; AC-36 enam pilihan dan wind ANTSHELL; FR-173 usulan lewat respons API yang diubah; FR-174 urutan dan bagian kosong). Test lama disesuaikan ke data toko (hot 04, soft 04, tagline, label gender lewat `data-gender`). Test hover swatch kini mengukur selisih piksel (tengah peragaan lebih dari 5 persen, akhir kurang dari 1 persen), karena Chrome merasterisasi frame diam yang sama sedikit berbeda antara GPU dan CPU (dibuktikan dengan probe, ukuran kanvas sama).
- Hasil: `check.sh` lolos, build bersih. Dengan DIN: dev 161 lolos (30 khusus produksi), produksi 191/191. Tanpa DIN: dev 161, produksi 191/191. Lebar 320 sampai 1440, dua tema, dua bahasa, axe 0. Pembersihan data uji: semua kolom cek 0 (cek baru: status tech).

### Sprint 31

- Audit: anti-slop (After), ponytail-audit, dan checklist UX ui-ux-pro-max sebelum perubahan, 14 temuan, dial ENERGY 1, RHYTHM 2, MOTION 1, hasil dan Delivery Gate di `docs/audit-sprint31.md` (semua PASS).
- Dihapus: `motion/` (Knit Field, swatch, Fabric Probe), `KnitDivider`, `SwatchView`, `FabricProbeView`, `SiteTicker` (bergerak terus dan memotong isinya), `SizeRuler` (menunjuk angka cm, bukan posisi di tabel), `useReducedMotion`, pola `knit-bg` dan `measure-grid`, ikon 192 dan 512, kunci kamus `probe.*`, ticker, dan `tech.genderLabel`. Gerak yang bukan hover atau fokus ikut hilang: penanda Size yang meluncur, cross-fade panel dan tema, `scroll-behavior: smooth`.
- Beranda: hero dari judul, lead, dua CTA, dan `TechIndex` (deretan logo tech berwarna ke `/teknologi#lab-<key>`, tinggi tetap, geser di dalam wadahnya). Nomor section dihapus karena meloncat saat testimoni kosong dan bersaing dengan nomor tech.
- Produk: indeks lompat, Core dikelompokkan Untuk pria dan Untuk wanita (tech dua gender tampil di keduanya, id di kartu pertama), lalu Graphic tanpa gambar. Kartu: garis atas warna tech, nomor, badge, logo, tagline, satu angka, potongan sebagai chip, tombol beli per potongan selebar kartu di HP, sisa potongan tanpa link disebut, "Lihat detail <TECH>". Foto galeri opsional dengan kategori = key tech, rasio 4:3, lazy.
- Keputusan: tombol primer jadi `--signal` (satu aksen untuk CTA). `body` tidak lagi memakai `overflow-x: clip`, jadi luberan terlihat oleh test. Padding samping HP 24 px. Hasil Size digulir hanya pada Enter, karena gulir saat blur membuat klik ke tab lain meleset. Filter Galeri memakai `.choice` supaya status terpilih terlihat. `useInView` aman tanpa IntersectionObserver.
- Favicon (tambahan): empat tautan ikon baru di `index.html`, `favicon-32.png` dihapus, nginx dan `serve-dist` menyajikan `favicon.svg` (mime.types bawaan, image/svg+xml) dan `favicon-96.png`. `scripts/favicon.mjs` dan sumbernya dihapus karena akan menimpa ikon baru.
- Test: `e2e/sprint31.spec.ts` (AC-38, AC-39, AC-40 untuk halaman Inggris di lebar tengah, FR-181a, FR-182a, FR-183a, FR-184a tanpa IntersectionObserver dan tanpa JS, favicon). `WIDTHS` ditambah 414. Test ilustrasi dihapus, diganti "tidak ada animasi berjalan saat diam" dan "baris Size ditandai langsung".
- Hasil: `check.sh` lolos. Dengan DIN: produksi 201/201, dev 169 lolos (32 khusus produksi). Tanpa DIN: produksi 201/201, dev 169. Lighthouse HP: Beranda 95 sampai 97, Produk 94 sampai 96, Accessibility dan Best Practices 100, CLS 0,001. Pembersihan data uji: semua kolom cek 0.
- Menunggu user: deploy frontend (tanpa migrasi), cek `favicon.svg` di VM memakai image/svg+xml.

### Sprint 32

- Lebar: `.wrap` sampai 1680 px (padding sama), kelas `.card-grid` `repeat(auto-fill, minmax(min(320px, 100%), 1fr))` di kartu Produk dan Testimoni, Galeri memakai kolom 320 px. Privasi dibatasi 60ch (sebelumnya 720 px, sekitar 85ch).
- Produk mulai 1280 px: Core kiri, Graphic kolom 360 px sticky di bawah header dengan scroll sendiri (`tabindex="0"` supaya bisa digeser dengan keyboard saat belum ada link collab). Di bawah 1280 Graphic di bawah Core.
- Cara beli: komponen `TechBuy` (radiogroup potongan yang punya link, panah dan Home/End, 44x44, pertama terpilih) dengan satu tombol `btn-primary` "Beli <potongan> di Shopee" (kamus `product.buyCut` per kanal), selebar kartu di bawah 768 px. Potongan tanpa link tetap disebut. Collab memakai `btn-primary btn-compact` (44 px).
- Logo: FLEXE dari `brand-src/tech/nvm-flexe.png` (365x160), AEZY 2 memakai logo AEZY dengan teks 2 lewat migrasi 0009 (hanya `logo_suffix` aezy-2, up dan down menjaga nilai lain) dan seed. Semua tech yang tampil kini berlogo.
- Test: `e2e/sprint32.spec.ts` (pilihan potongan mengubah href dan label, satu tombol per kartu, gaya signal dua tema, tanpa scroll horizontal 320, 768, 1280, 1920 di semua rute publik, lebar 1440, 1680, 1920, sticky dan scroll Graphic, logo). Test lama disesuaikan ke radiogroup dan logo baru. `TestMigration0009` di Go.
- Hasil: `check.sh` lolos. Satu putaran produksi dengan DIN 212/218, enam gagal dari test baru dan axe (wadah scroll tanpa fokus, harapan kolom 1440, ukuran paragraf, Privasi 85ch), diperbaiki lalu spec terkait diulang: 49/49 dan 74/74. Migrasi 0009 up, down, up di `nvm_compro_test` lolos, tech lain tidak berubah. Pembersihan data uji: semua kolom cek 0.
- Menunggu user: deploy backend (migrasi 0009) dan frontend.
- Revisi Beranda (atas permintaan Rifky): kanvas Knit Field di hero dipulihkan dari commit aedf077 (`motion/KnitField.ts`, `motion/theme.ts`, hero dan CSS scoped). Perilaku lama tetap: berhenti lewat IntersectionObserver dan visibilitychange, gambar diam saat `prefers-reduced-motion`, tanpa frame saat diam. Konstruktor dibungkus try/catch, jadi tanpa canvas 2D hero tetap teks biasa. Pola `measure-grid` di belakang hero tidak dipulihkan (FR-176, bukan bagian kanvas). Swatch, Fabric Probe, dan KnitDivider tetap tidak dipakai.
- Lab Index Beranda dihapus (filter Semua/Men/Women, angka material system dan on the rack), begitu juga deretan logo tech di hero dan kunci kamus `home.labIndex`, `labLoading`, `labEmpty`, `labFilter`, `systems`, `onRack`. `TechIndex` dan `/api/lab-stats` tetap (dipakai Produk dan label tombol "Lihat 10 material system").
- Test: AC-38 kini mengizinkan tepat satu canvas di `/` dan `/en` (DOM dan HTML prerender) dan tetap melarang canvas lain, swatch, Fabric Probe, KnitDivider, `knit-bg`, dan manifest. Test Lab index di Beranda dihapus. Test baru di sprint32: hero tanpa logo dan Lab index plus axe dua tema, bereaksi lalu berhenti, berhenti saat tab tersembunyi dan hero keluar layar, diam saat reduced motion, hero terbaca bila kanvas gagal.
- Hasil: `check.sh` lolos. Produksi dengan DIN, AC-38 dan Beranda: 7/7. Lighthouse HP Beranda ID dan EN tiga kali: performa 97, Accessibility 100, Best Practices 100, SEO 83 (canonical relatif tanpa `VITE_PUBLIC_BASE_URL`, seperti sebelumnya), LCP 2,3 sampai 2,4 s, CLS 0, TBT 2 sampai 27 ms. Pembersihan data uji: semua kolom cek 0.
