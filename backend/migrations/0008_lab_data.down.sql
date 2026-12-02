-- Kembali ke data sebelum 0008 (seed di commit 1f37bde). on_rack, visible, genders, fits,
-- dan tech_links tidak disentuh.
UPDATE techs t SET technology_label = v.technology_label, needs = v.needs, tagline = v.tagline, description = v.description
FROM (VALUES
  ('aezy', 'Air feel technology', ARRAY['hot']::text[], 'For days that run hot.', 'Lightweight performance fabric. Breathable, fast-drying and air-feel soft. Engineered for movement and everyday climate control, with elastic recovery that stays stable after long wear.'),
  ('aezy-cotton', '', ARRAY['hot', 'soft']::text[], 'AEZY, with a cotton hand.', 'The AEZY system with a cotton touch. The natural, familiar feel of cotton on the skin, with the easy breathability AEZY is known for. Made for long days and everyday wear.'),
  ('aezy-2', '', ARRAY['hot', 'move']::text[], 'AEZY, refined.', 'The next generation of our AEZY system. The same air-feel lightness you know, refined in the lab for a smoother hand and easier movement through the day.'),
  ('formlock', 'Contour conditioning technology', ARRAY['shape']::text[], 'For cuts that refuse to sag.', 'A structural construction system. Seam-lock paneling and dense contour knits engineered to hold their silhouette wash after wash, so the cut stays as sharp as day one.'),
  ('formlock-2', '', ARRAY['shape']::text[], 'FORMLOCK, in more cuts.', 'The next generation of FORMLOCK. The same shape-holding structure, developed further across more silhouettes, from clean regular cuts to boxy and oversized fits that keep their form.'),
  ('curflex', 'Smooth flex technology', ARRAY['move']::text[], 'For bodies that never sit still.', 'Four-way curve-flex stretch. Moves with your body and recovers its shape for all-day mobility without losing structure. Built to flatter the figure and free the movement.'),
  ('puffmax', '', ARRAY['soft']::text[], 'For when soft is the whole point.', 'Maximum loft and density. A plush, cushioned hand that feels like being wrapped in a cloud. Extra-soft and substantial, with comfort that holds up wear after wear.'),
  ('therco', '', ARRAY['cold']::text[], 'For cold mornings and freezing offices.', 'A thermal comfort system built for cooler hours. Designed to keep warmth close to the body while staying easy to layer and comfortable from morning to night.'),
  ('antshell', '', ARRAY['layer']::text[], 'For a cleaner outer layer.', 'An outer-layer system inspired by a lightweight shell. Built to feel light on the body while giving everyday pieces a clean, protective outer face.'),
  ('flexe', '', ARRAY['move']::text[], 'For a full range of motion.', 'A flexible system made for full range of motion. Bends and moves with you, then settles back into shape, so the fit feels easy whether you are moving or standing still.'),
  ('meltwrap', '', ARRAY['soft']::text[], 'For a second-skin drape.', 'A soft, fluid system that drapes close to the body. Smooth against the skin and light in the hand, it wraps the figure gently for an easy, second-skin feel.')
) AS v (key, technology_label, needs, tagline, description)
WHERE t.key = v.key;

UPDATE tech_i18n i SET tagline = v.tagline, description = v.description
FROM (VALUES
  ('aezy', 'en', 'For days that run hot.', 'Lightweight performance fabric. Breathable, fast-drying and air-feel soft. Engineered for movement and everyday climate control, with elastic recovery that stays stable after long wear.'),
  ('aezy-cotton', 'en', 'AEZY, with a cotton hand.', 'The AEZY system with a cotton touch. The natural, familiar feel of cotton on the skin, with the easy breathability AEZY is known for. Made for long days and everyday wear.'),
  ('aezy-2', 'en', 'AEZY, refined.', 'The next generation of our AEZY system. The same air-feel lightness you know, refined in the lab for a smoother hand and easier movement through the day.'),
  ('formlock', 'en', 'For cuts that refuse to sag.', 'A structural construction system. Seam-lock paneling and dense contour knits engineered to hold their silhouette wash after wash, so the cut stays as sharp as day one.'),
  ('formlock-2', 'en', 'FORMLOCK, in more cuts.', 'The next generation of FORMLOCK. The same shape-holding structure, developed further across more silhouettes, from clean regular cuts to boxy and oversized fits that keep their form.'),
  ('curflex', 'en', 'For bodies that never sit still.', 'Four-way curve-flex stretch. Moves with your body and recovers its shape for all-day mobility without losing structure. Built to flatter the figure and free the movement.'),
  ('puffmax', 'en', 'For when soft is the whole point.', 'Maximum loft and density. A plush, cushioned hand that feels like being wrapped in a cloud. Extra-soft and substantial, with comfort that holds up wear after wear.'),
  ('therco', 'en', 'For cold mornings and freezing offices.', 'A thermal comfort system built for cooler hours. Designed to keep warmth close to the body while staying easy to layer and comfortable from morning to night.'),
  ('antshell', 'en', 'For a cleaner outer layer.', 'An outer-layer system inspired by a lightweight shell. Built to feel light on the body while giving everyday pieces a clean, protective outer face.'),
  ('flexe', 'en', 'For a full range of motion.', 'A flexible system made for full range of motion. Bends and moves with you, then settles back into shape, so the fit feels easy whether you are moving or standing still.'),
  ('meltwrap', 'en', 'For a second-skin drape.', 'A soft, fluid system that drapes close to the body. Smooth against the skin and light in the hand, it wraps the figure gently for an easy, second-skin feel.'),
  ('aezy', 'id', 'Untuk hari-hari yang terasa gerah.', 'Kain performa yang ringan. Bernapas, cepat kering, dan lembut seperti udara. Direkayasa untuk bergerak dan menjaga kenyamanan di iklim sehari-hari, dengan pemulihan elastis yang tetap stabil setelah lama dipakai.'),
  ('aezy-cotton', 'id', 'AEZY, dengan sentuhan katun.', 'Sistem AEZY dengan sentuhan katun. Rasa katun yang alami dan akrab di kulit, dengan kemampuan bernapas khas AEZY. Dibuat untuk hari yang panjang dan pemakaian sehari-hari.'),
  ('aezy-2', 'id', 'AEZY, disempurnakan.', 'Generasi berikutnya dari sistem AEZY kami. Ringan seperti udara yang sudah kamu kenal, disempurnakan di lab untuk sentuhan yang lebih halus dan gerak yang lebih leluasa sepanjang hari.'),
  ('formlock', 'id', 'Untuk potongan yang menolak melorot.', 'Sistem konstruksi struktural. Panel seam-lock dan rajutan kontur yang padat, direkayasa untuk menjaga siluetnya dari cucian ke cucian, sehingga potongannya tetap setajam hari pertama.'),
  ('formlock-2', 'id', 'FORMLOCK, dalam lebih banyak potongan.', 'Generasi berikutnya dari FORMLOCK. Struktur penahan bentuk yang sama, dikembangkan lebih jauh ke lebih banyak siluet, dari potongan regular yang rapi sampai fit boxy dan oversized yang tetap terjaga bentuknya.'),
  ('curflex', 'id', 'Untuk tubuh yang tidak pernah diam.', 'Stretch curve-flex empat arah. Bergerak bersama tubuhmu dan kembali ke bentuknya, untuk mobilitas sepanjang hari tanpa kehilangan struktur. Dibuat untuk menonjolkan bentuk tubuh dan membebaskan gerak.'),
  ('puffmax', 'id', 'Untuk saat lembut adalah tujuannya.', 'Loft dan kepadatan maksimal. Sentuhan tebal dan empuk yang terasa seperti dibungkus awan. Ekstra lembut dan berbobot, dengan kenyamanan yang bertahan dari pemakaian ke pemakaian.'),
  ('therco', 'id', 'Untuk pagi yang dingin dan kantor yang membeku.', 'Sistem kenyamanan termal untuk jam-jam yang lebih sejuk. Dirancang untuk menjaga hangat tetap dekat dengan tubuh, sambil tetap mudah dilapis dan nyaman dari pagi sampai malam.'),
  ('antshell', 'id', 'Untuk lapisan luar yang lebih rapi.', 'Sistem lapisan luar yang terinspirasi dari cangkang ringan. Dibuat agar terasa ringan di badan, sambil memberi pakaian sehari-hari permukaan luar yang rapi dan melindungi.'),
  ('flexe', 'id', 'Untuk rentang gerak penuh.', 'Sistem lentur yang dibuat untuk rentang gerak penuh. Menekuk dan bergerak bersamamu, lalu kembali ke bentuknya, sehingga fit terasa leluasa saat kamu bergerak maupun diam.'),
  ('meltwrap', 'id', 'Untuk jatuh kain seperti kulit kedua.', 'Sistem yang lembut dan cair, jatuh dekat ke tubuh. Halus di kulit dan ringan di tangan, membalut bentuk tubuh dengan lembut untuk rasa nyaman seperti kulit kedua.')
) AS v (key, lang, tagline, description)
WHERE i.tech_key = v.key AND i.lang = v.lang;

ALTER TABLE tech_i18n DROP COLUMN badge, DROP COLUMN features;

ALTER TABLE techs
  DROP COLUMN partner, DROP COLUMN logo_suffix, DROP COLUMN color_light, DROP COLUMN color_dark,
  DROP COLUMN status, DROP COLUMN material, DROP COLUMN weight, DROP COLUMN cuts,
  DROP COLUMN metrics, DROP COLUMN metric_comparator, DROP COLUMN scores,
  DROP COLUMN score_comparator, DROP COLUMN structure;
