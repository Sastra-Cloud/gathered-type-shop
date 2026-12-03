CREATE TABLE IF NOT EXISTS shop.settings(key text PRIMARY KEY,data jsonb NOT NULL);
INSERT INTO shop.settings(key,data) VALUES('cash','{"rate":4100,"offlineHours":48}') ON CONFLICT DO NOTHING;
ALTER TABLE shop.orders ADD COLUMN IF NOT EXISTS reporting_excluded boolean NOT NULL DEFAULT false;
