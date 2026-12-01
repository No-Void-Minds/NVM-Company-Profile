-- Dijalankan user sekali sebagai superuser dengan psql, bukan oleh aplikasi:
--   psql -U <superuser> -d postgres -f 00-bootstrap.sql                       (produksi, nvm_compro)
--   psql -U postgres -d postgres -v db=nvm_compro_test -f 00-bootstrap.sql    (PC dev)
-- Password diminta interaktif agar tidak tertinggal di riwayat shell.
-- Boleh juga diberikan lewat -v migrator_password=... -v app_password=...
-- Role yang sudah ada tidak dibuat ulang dan passwordnya tidak diubah, jadi skrip ini bisa
-- dijalankan lagi untuk database kedua di server yang sama.

\set ON_ERROR_STOP on

\if :{?db}
\else
  \set db nvm_compro
\endif

\if :{?migrator_password}
\else
  \prompt 'Password compro_migrator (diabaikan bila role sudah ada): ' migrator_password
\endif
\if :{?app_password}
\else
  \prompt 'Password compro_app (diabaikan bila role sudah ada): ' app_password
\endif

SELECT format('CREATE ROLE compro_migrator LOGIN PASSWORD %L', :'migrator_password')
WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'compro_migrator') \gexec
SELECT format('CREATE ROLE compro_app LOGIN PASSWORD %L', :'app_password')
WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'compro_app') \gexec

CREATE DATABASE :"db" OWNER compro_migrator;

-- Container ini dipakai bersama NVM-Internal dan nvm-doomsday, jadi role lain tidak boleh masuk.
REVOKE ALL ON DATABASE :"db" FROM PUBLIC;
GRANT CONNECT ON DATABASE :"db" TO compro_app;

\connect :db

REVOKE ALL ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO compro_app;

ALTER DEFAULT PRIVILEGES FOR ROLE compro_migrator IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO compro_app;

-- audit_log memakai bigserial, INSERT gagal tanpa hak atas sequence.
ALTER DEFAULT PRIVILEGES FOR ROLE compro_migrator IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO compro_app;
