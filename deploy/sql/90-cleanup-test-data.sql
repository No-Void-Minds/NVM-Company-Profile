-- Menghapus data uji (awalan UJI dan akun uji-admin). Dijalankan user sebagai compro_app, sekali, setelah pengujian:
--   psql "$DATABASE_URL" -f deploy/sql/90-cleanup-test-data.sql
-- Laptop dev tidak punya psql, jadi dari folder repo di VM bisa memakai container Postgres:
--   docker exec -i -e PGPASSWORD=<password> <container> psql -U compro_app -d nvm_compro < deploy/sql/90-cleanup-test-data.sql
--
-- Awalan dicocokkan sebagai 'UJI ' dengan spasi, sehingga nama asli seperti "UJIAN" tidak ikut.
-- Audit log dihapus lebih dulu, karena menghapus akun hanya mengosongkan user_id-nya.
-- Akun rifky dan aktivitasnya tidak disentuh.
--
-- File media hasil uji, dijalankan dari root repo setelah skrip ini:
--   Git Bash:   rm -f backend/var/media/*.webp
--   PowerShell: Remove-Item backend\var\media\*.webp
-- Lewati perintah ini bila backend dev sudah menyimpan foto asli, karena semua file di sana ikut terhapus.

\set ON_ERROR_STOP on

BEGIN;

DELETE FROM inquiries WHERE name LIKE 'UJI %';
DELETE FROM gallery_items WHERE alt LIKE 'UJI %' OR caption LIKE 'UJI %';
DELETE FROM testimonials WHERE transcript LIKE 'UJI %';
DELETE FROM tech_links WHERE channel = 'shopify' AND url LIKE '%/uji-%';

DELETE FROM sessions WHERE user_id IN (SELECT id FROM admin_users WHERE username = 'uji-admin');
DELETE FROM audit_log WHERE user_id IN (SELECT id FROM admin_users WHERE username = 'uji-admin');
DELETE FROM admin_users WHERE username = 'uji-admin';

COMMIT;

-- Semua angka di bawah harus 0.
SELECT
  (SELECT count(*) FROM inquiries WHERE name LIKE 'UJI %') AS inquiry_uji,
  (SELECT count(*) FROM gallery_items WHERE alt LIKE 'UJI %' OR caption LIKE 'UJI %') AS galeri_uji,
  (SELECT count(*) FROM testimonials WHERE transcript LIKE 'UJI %') AS testimoni_uji,
  (SELECT count(*) FROM admin_users WHERE username = 'uji-admin') AS akun_uji,
  (SELECT count(*) FROM techs WHERE on_rack) AS tech_on_rack,
  (SELECT count(*) FROM collabs WHERE key = 'moana' AND available) AS moana_available,
  (SELECT count(*) FROM tech_links WHERE url LIKE '%/uji-%') AS link_uji,
  (SELECT count(*) FROM site_settings WHERE key = 'buy_channel' AND value->>'channel' <> 'shopee') AS saklar_bukan_shopee,
  (SELECT count(*) FROM techs WHERE key = 'flexe' AND genders <> '{women}') AS gender_flexe_berubah,
  -- 0008: only MELTWRAP is usulan, every other tech stays ok
  (SELECT count(*) FROM techs WHERE status <> CASE key WHEN 'meltwrap' THEN 'usulan' ELSE 'ok' END) AS status_tech_berubah;
