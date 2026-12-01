-- Revisi v1.3 (SRS 15.3, 15.4). Aman untuk database yang sudah berisi data: hanya menambah
-- kolom dan baris pengaturan. Link Shopee, on_rack, dan visible tidak disentuh.

-- Gender per tech dan collab (FR-140). Nilai awal dari tabel SRS 15.3, bisa diubah di admin.
ALTER TABLE techs ADD COLUMN genders text[] NOT NULL DEFAULT '{men}'
  CONSTRAINT techs_genders_check CHECK (cardinality(genders) >= 1 AND genders <@ '{men,women}'::text[]);
UPDATE techs SET genders = '{women}' WHERE key IN ('curflex', 'meltwrap');
ALTER TABLE techs ALTER COLUMN genders DROP DEFAULT;

ALTER TABLE collabs ADD COLUMN genders text[] NOT NULL DEFAULT '{men}'
  CONSTRAINT collabs_genders_check CHECK (cardinality(genders) >= 1 AND genders <@ '{men,women}'::text[]);
ALTER TABLE collabs ALTER COLUMN genders DROP DEFAULT;

-- Kanal per link (FR-152). Baris lama otomatis shopee, jadi semua link Shopee tetap ada.
ALTER TABLE tech_links ADD COLUMN channel text NOT NULL DEFAULT 'shopee'
  CONSTRAINT tech_links_channel_check CHECK (channel IN ('shopee', 'shopify'));
ALTER TABLE tech_links DROP CONSTRAINT tech_links_tech_key_fit_key;
ALTER TABLE tech_links ADD CONSTRAINT tech_links_tech_key_fit_channel_key
  UNIQUE NULLS NOT DISTINCT (tech_key, fit, channel);
-- Host Shopee tetap untuk baris shopee. Host Shopify dicek backend terhadap shopify_host saat disimpan.
ALTER TABLE tech_links DROP CONSTRAINT tech_links_url_check;
ALTER TABLE tech_links ADD CONSTRAINT tech_links_url_check CHECK (
  (channel = 'shopee' AND url ~ '^https://shopee\.co\.id([/?#]|$)')
  OR (channel = 'shopify' AND url ~ '^https://[^/?#]+')
);

ALTER TABLE collabs ADD COLUMN url_shopify text
  CONSTRAINT collabs_url_shopify_check CHECK (url_shopify IS NULL OR url_shopify ~ '^https://[^/?#]+');

-- Saklar tujuan beli dan domain toko Shopify (FR-150, FR-151). Nilai yang sudah ada tidak ditimpa.
INSERT INTO site_settings (key, value) VALUES
  ('buy_channel', '{"channel": "shopee"}'),
  ('shopify_host', '{"host": "novoidminds.id"}')
ON CONFLICT DO NOTHING;
