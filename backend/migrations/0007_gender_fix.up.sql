-- Revisi v1.3.2 (SRS tabel 15.3): THERCO dan FLEXE pindah ke Women. Hanya baris yang masih
-- bernilai awal {men}, supaya gender yang sudah diubah lewat admin tidak ditimpa.
UPDATE techs SET genders = '{women}' WHERE key IN ('therco', 'flexe') AND genders = '{men}';
