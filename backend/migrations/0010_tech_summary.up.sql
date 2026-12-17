-- Revisi kartu Produk: deskripsi ringkas satu kalimat per tech, sama untuk ID dan EN.
ALTER TABLE techs ADD COLUMN summary text NOT NULL DEFAULT '';

UPDATE techs SET summary = v.summary FROM (VALUES
  ('aezy', 'Ringan, lembut, lentur, dan adem untuk aktivitas sehari-hari.'),
  ('aezy-cotton', 'AEZY dengan sentuhan katun, ringan dan lentur.'),
  ('aezy-2', 'Lebih sejuk, sangat lembut, dan cepat melepas panas tubuh.'),
  ('formlock', 'Bahan lebih berisi yang menjaga bentuk kaos tetap rapi.'),
  ('formlock-2', 'Siluet tetap tegas, kini lebih puffy dan lembut.'),
  ('curflex', 'Mengikuti siluet tubuh dan bebas bergerak sepanjang hari.'),
  ('puffmax', 'Heavyweight yang tebal dan ekstra lembut.'),
  ('therco', 'Rapi dan modern, siluet berisi tanpa terasa kaku.'),
  ('antshell', 'Lapisan pelindung dari angin dan air yang ikut bergerak.'),
  ('flexe', 'Jeans slim yang nyaman dipakai bergerak.')
) AS v (key, summary) WHERE techs.key = v.key;
