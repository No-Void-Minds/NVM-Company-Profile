-- Kembali ke nilai 0006, hanya untuk baris yang masih bernilai dari 0007.
UPDATE techs SET genders = '{men}' WHERE key IN ('therco', 'flexe') AND genders = '{women}';
