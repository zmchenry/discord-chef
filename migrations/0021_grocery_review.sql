-- The Sunday grocery review (wiki/chef/grocery-review.md).
--
-- grocery_choices holds one decision per week and ingredient, keyed the way
-- the list builder matches items (itemKey in shared/shopping/aggregate.ts), so
-- an ingredient two recipes share is decided once.

CREATE TABLE grocery_choices (
  week_id            TEXT NOT NULL REFERENCES weeks(id) ON DELETE CASCADE,
  item_key           TEXT NOT NULL CHECK (length(item_key) > 2),
  choice             TEXT NOT NULL CHECK (choice IN ('get', 'have', 'skip', 'swap')),
  swap_name          TEXT CHECK (swap_name IS NULL OR length(trim(swap_name)) > 0),
  swap_ingredient_id INTEGER REFERENCES ingredients(id) ON DELETE SET NULL,
  updated_at         INTEGER NOT NULL,
  updated_by         TEXT REFERENCES users(id) ON DELETE SET NULL,
  PRIMARY KEY (week_id, item_key),
  CHECK ((choice = 'swap') = (swap_name IS NOT NULL))
);

ALTER TABLE shopping_items ADD COLUMN replaces TEXT NOT NULL DEFAULT '[]'
  CHECK (json_valid(replaces) AND json_type(replaces) = 'array');

ALTER TABLE shopping_lists ADD COLUMN input_signature TEXT;

ALTER TABLE shopping_lists ADD COLUMN built_from TEXT
  CHECK (built_from IS NULL OR (json_valid(built_from) AND json_type(built_from) = 'array'));

ALTER TABLE weeks ADD COLUMN list_change TEXT
  CHECK (list_change IS NULL OR json_valid(list_change));
