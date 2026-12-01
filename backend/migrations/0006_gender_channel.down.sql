-- Link Shopee dan pengaturan lama tetap. Hanya yang ditambah 0006 yang dihapus.
DELETE FROM site_settings WHERE key IN ('buy_channel', 'shopify_host');

ALTER TABLE collabs DROP COLUMN url_shopify;

DELETE FROM tech_links WHERE channel = 'shopify';
ALTER TABLE tech_links DROP CONSTRAINT tech_links_url_check;
ALTER TABLE tech_links DROP CONSTRAINT tech_links_tech_key_fit_channel_key;
ALTER TABLE tech_links DROP COLUMN channel;
ALTER TABLE tech_links ADD CONSTRAINT tech_links_tech_key_fit_key UNIQUE NULLS NOT DISTINCT (tech_key, fit);
ALTER TABLE tech_links ADD CONSTRAINT tech_links_url_check CHECK (url ~ '^https://shopee\.co\.id([/?#]|$)');

ALTER TABLE collabs DROP COLUMN genders;
ALTER TABLE techs DROP COLUMN genders;
