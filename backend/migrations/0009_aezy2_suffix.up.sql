-- Revisi Sprint 32: AEZY 2 memakai logo AEZY dengan teks tambahan 2, seperti FORMLOCK 2.
-- Hanya baris yang masih kosong, supaya isi lain tidak ditimpa.
UPDATE techs SET logo_suffix = '2' WHERE key = 'aezy-2' AND logo_suffix = '';
