-- The store split (wiki/chef/store-split.md): one list, each item at one
-- store. The household shops at Walmart (online) and Publix, so Aldi is
-- hidden; its rows and prices stay.

ALTER TABLE stores ADD COLUMN hidden INTEGER NOT NULL DEFAULT 0 CHECK (hidden IN (0, 1));

-- A store with a search URL is ordered online: its rows link to a search
-- for the item.
ALTER TABLE stores ADD COLUMN search_url TEXT;

UPDATE stores SET hidden = 1 WHERE name = 'Aldi';
UPDATE stores SET search_url = 'https://www.walmart.com/search?q=' WHERE name = 'Walmart';

-- This week's store for one item, when it differs from the ingredient's
-- pin (what the online order didn't have).
ALTER TABLE shopping_items ADD COLUMN store_id INTEGER REFERENCES stores(id) ON DELETE SET NULL;

-- No pin means the default store, so a pin to it, or to a hidden store, goes.
UPDATE ingredients SET store_id = NULL
  WHERE store_id IN (SELECT id FROM stores WHERE hidden = 1 OR is_default = 1);
