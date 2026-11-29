-- Typed meals: a planned meal with no recipe (feature typed-meals).
--
-- plan_slots gains kind 'custom' plus free_text and link_url. SQLite cannot
-- alter a CHECK, so the table is rebuilt with the same columns and rows.
-- plan_slot_portions.slot_id references plan_slots(id) ON DELETE CASCADE and
-- D1 cannot switch foreign keys off, so dropping plan_slots would delete every
-- portions row with it. The portions are copied aside first and put back after
-- the rebuild. INSERT OR IGNORE keeps the restore safe whether or not the drop
-- cascaded.

CREATE TABLE plan_slot_portions_keep AS SELECT * FROM plan_slot_portions;

CREATE TABLE plan_slots_new (
  id         INTEGER PRIMARY KEY,
  week_id    TEXT NOT NULL REFERENCES weeks(id) ON DELETE CASCADE,
  day        INTEGER NOT NULL CHECK (day BETWEEN 0 AND 6),
  meal       TEXT NOT NULL CHECK (meal IN ('breakfast', 'lunch', 'dinner')),
  kind       TEXT NOT NULL CHECK (kind IN ('recipe', 'leftovers', 'eat_out', 'skip', 'custom')),
  recipe_id  TEXT REFERENCES recipes(id),
  servings   INTEGER CHECK (servings IS NULL OR servings > 0),
  source     TEXT NOT NULL DEFAULT 'manual' CHECK (source IN ('manual', 'auto', 'suggested')),
  locked     INTEGER NOT NULL DEFAULT 0 CHECK (locked IN (0, 1)),
  updated_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  updated_at INTEGER NOT NULL,
  free_text  TEXT CHECK (free_text IS NULL OR length(trim(free_text)) > 0),
  link_url   TEXT CHECK (link_url IS NULL OR length(trim(link_url)) > 0),
  UNIQUE (week_id, day, meal),
  CHECK ((kind = 'recipe') = (recipe_id IS NOT NULL)),
  CHECK ((kind = 'custom') = (free_text IS NOT NULL OR link_url IS NOT NULL))
);

INSERT INTO plan_slots_new (id, week_id, day, meal, kind, recipe_id, servings, source, locked, updated_by, updated_at)
  SELECT id, week_id, day, meal, kind, recipe_id, servings, source, locked, updated_by, updated_at FROM plan_slots;

DROP TABLE plan_slots;

ALTER TABLE plan_slots_new RENAME TO plan_slots;

CREATE INDEX plan_slots_recipe ON plan_slots(recipe_id, week_id) WHERE recipe_id IS NOT NULL;

INSERT OR IGNORE INTO plan_slot_portions SELECT * FROM plan_slot_portions_keep;

DROP TABLE plan_slot_portions_keep;
