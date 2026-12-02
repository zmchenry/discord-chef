-- Recipe data (wiki/chef/recipe-data.md): steps, servings and ingredient lines read from the
-- 4 linked recipes' own pages, in the pages' order. Data only. A recipe is filled only while it
-- is exactly as in the 2026-12-01 export, so a fresh database (tests) and anything a person has
-- edited stay as they are. The estimates row is stamped so the nutrition cron leaves lines the
-- page gives no amount alone. Chopped Cheese and Bacon and Lettuce Sandwiches are one sandwich
-- each (Zach, 2026-12-02).

CREATE TABLE IF NOT EXISTS _m0025 (recipe_id TEXT PRIMARY KEY);

INSERT OR IGNORE INTO _m0025 (recipe_id)
  SELECT r.id FROM recipes r WHERE r.id = 'eef5669f-6dbd-4fb1-94ec-152f432cc6a8'
    AND r.archived_at IS NULL
    AND json_array_length(r.instructions) = 0
    AND r.servings IS NULL
    AND (SELECT count(*) FROM recipe_ingredients WHERE recipe_id = r.id) = 6
    AND (r.notes IS NULL OR instr(r.notes, 'Steps, servings and ingredients from ethanchlebowski.com, imported 2026-12.') = 0)
    AND (SELECT count(*) FROM recipe_ingredients WHERE recipe_id = r.id AND ((position = 0 AND raw_text = 'Ground Beef' AND quantity = 1 AND unit = 'lb' AND group_label IS NULL) OR (position = 1 AND raw_text = 'Tomato Paste' AND quantity = 2 AND unit = 'tbsp' AND group_label IS NULL) OR (position = 2 AND raw_text = 'Yogurt' AND quantity = 1 AND unit = 'cup' AND group_label IS NULL) OR (position = 3 AND raw_text = 'Green Chili Sauce' AND quantity = 3 AND unit = 'tbsp' AND group_label IS NULL) OR (position = 4 AND raw_text = 'Lettuce' AND quantity = 1 AND unit = 'head' AND group_label IS NULL) OR (position = 5 AND raw_text = 'Tortilla chips' AND quantity = 2 AND unit = 'package' AND group_label IS NULL))) = 6;
INSERT OR IGNORE INTO _m0025 (recipe_id)
  SELECT r.id FROM recipes r WHERE r.id = 'b3804a45-a3c5-4967-8425-d09a67018df4'
    AND r.archived_at IS NULL
    AND json_array_length(r.instructions) = 0
    AND r.servings IS NULL
    AND (SELECT count(*) FROM recipe_ingredients WHERE recipe_id = r.id) = 3
    AND (r.notes IS NULL OR instr(r.notes, 'Steps, servings and ingredients from recipetineats.com, imported 2026-12.') = 0)
    AND (SELECT count(*) FROM recipe_ingredients WHERE recipe_id = r.id AND ((position = 0 AND raw_text = 'Rice' AND quantity = 2 AND unit = 'cup' AND group_label IS NULL) OR (position = 1 AND raw_text = 'Naan' AND quantity = 4 AND unit IS NULL AND group_label IS NULL) OR (position = 2 AND raw_text = 'Chicken' AND quantity = 1.5 AND unit = 'lb' AND group_label IS NULL))) = 3;
INSERT OR IGNORE INTO _m0025 (recipe_id)
  SELECT r.id FROM recipes r WHERE r.id = '484d04dc-edba-4d00-84a2-d3b2ee0a5f68'
    AND r.archived_at IS NULL
    AND json_array_length(r.instructions) = 0
    AND r.servings IS NULL
    AND (SELECT count(*) FROM recipe_ingredients WHERE recipe_id = r.id) = 6
    AND (r.notes IS NULL OR instr(r.notes, 'Steps, servings and ingredients from delish.com, imported 2026-12.') = 0)
    AND (SELECT count(*) FROM recipe_ingredients WHERE recipe_id = r.id AND ((position = 0 AND raw_text = 'Pasta' AND quantity = 1 AND unit = 'lb' AND group_label IS NULL) OR (position = 1 AND raw_text = 'Kale' AND quantity = 2 AND unit = 'cup' AND group_label IS NULL) OR (position = 2 AND raw_text = 'Chicken Breast' AND quantity = 1 AND unit = 'lb' AND group_label IS NULL) OR (position = 3 AND raw_text = 'Garlic' AND quantity = 3 AND unit = 'clove' AND group_label IS NULL) OR (position = 4 AND raw_text = 'Basil' AND quantity = 1 AND unit = 'cup' AND group_label IS NULL) OR (position = 5 AND raw_text = 'Shredded Parmesan' AND quantity = 0.5 AND unit = 'cup' AND group_label IS NULL))) = 6;
INSERT OR IGNORE INTO _m0025 (recipe_id)
  SELECT r.id FROM recipes r WHERE r.id = 'c8055750-a5d3-46d3-a171-85ee18f9c25c'
    AND r.archived_at IS NULL
    AND json_array_length(r.instructions) = 0
    AND r.servings IS NULL
    AND (SELECT count(*) FROM recipe_ingredients WHERE recipe_id = r.id) = 6
    AND (r.notes IS NULL OR instr(r.notes, 'Steps, servings and ingredients from inspiredtaste.net, imported 2026-12.') = 0)
    AND (SELECT count(*) FROM recipe_ingredients WHERE recipe_id = r.id AND ((position = 0 AND raw_text = 'Flour' AND quantity = 1.5 AND unit = 'cup' AND group_label IS NULL) OR (position = 1 AND raw_text = 'Sugar' AND quantity = 0.5 AND unit = 'cup' AND group_label IS NULL) OR (position = 2 AND raw_text = 'Eggs' AND quantity = 2 AND unit IS NULL AND group_label IS NULL) OR (position = 3 AND raw_text = 'Milk' AND quantity = 0.75 AND unit = 'cup' AND group_label IS NULL) OR (position = 4 AND raw_text = 'Vanilla' AND quantity = 1 AND unit = 'tsp' AND group_label IS NULL) OR (position = 5 AND raw_text = 'Blueberries' AND quantity = 0.75 AND unit = 'cup' AND group_label IS NULL))) = 6;

INSERT OR IGNORE INTO ingredients (name, section, perishable, created_at) SELECT 'ground cumin', 'Pantry', 0, unixepoch() * 1000 WHERE EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id IN ('b3804a45-a3c5-4967-8425-d09a67018df4', 'eef5669f-6dbd-4fb1-94ec-152f432cc6a8'));
INSERT OR IGNORE INTO ingredients (name, section, perishable, created_at) SELECT 'cayenne pepper', 'Pantry', 0, unixepoch() * 1000 WHERE EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id IN ('eef5669f-6dbd-4fb1-94ec-152f432cc6a8'));
INSERT OR IGNORE INTO ingredients (name, section, perishable, created_at) SELECT 'plain non-fat yogurt', 'Dairy & Eggs', 1, unixepoch() * 1000 WHERE EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id IN ('eef5669f-6dbd-4fb1-94ec-152f432cc6a8'));
INSERT OR IGNORE INTO ingredients (name, section, perishable, created_at) SELECT 'pickled jalapeños', 'Pantry', 0, unixepoch() * 1000 WHERE EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id IN ('eef5669f-6dbd-4fb1-94ec-152f432cc6a8'));
INSERT OR IGNORE INTO ingredients (name, section, perishable, created_at) SELECT 'chicken thighs', 'Meat & Seafood', 1, unixepoch() * 1000 WHERE EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id IN ('b3804a45-a3c5-4967-8425-d09a67018df4'));
INSERT OR IGNORE INTO ingredients (name, section, perishable, created_at) SELECT 'lemon juice', 'Pantry', 0, unixepoch() * 1000 WHERE EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id IN ('b3804a45-a3c5-4967-8425-d09a67018df4'));
INSERT OR IGNORE INTO ingredients (name, section, perishable, created_at) SELECT 'garam masala', 'Pantry', 0, unixepoch() * 1000 WHERE EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id IN ('b3804a45-a3c5-4967-8425-d09a67018df4'));
INSERT OR IGNORE INTO ingredients (name, section, perishable, created_at) SELECT 'ginger', 'Produce', 1, unixepoch() * 1000 WHERE EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id IN ('b3804a45-a3c5-4967-8425-d09a67018df4'));
INSERT OR IGNORE INTO ingredients (name, section, perishable, created_at) SELECT 'tomato passata', 'Pantry', 0, unixepoch() * 1000 WHERE EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id IN ('b3804a45-a3c5-4967-8425-d09a67018df4'));
INSERT OR IGNORE INTO ingredients (name, section, perishable, created_at) SELECT 'heavy cream', 'Dairy & Eggs', 1, unixepoch() * 1000 WHERE EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id IN ('b3804a45-a3c5-4967-8425-d09a67018df4'));
INSERT OR IGNORE INTO ingredients (name, section, perishable, created_at) SELECT 'basmati rice', 'Pantry', 0, unixepoch() * 1000 WHERE EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id IN ('b3804a45-a3c5-4967-8425-d09a67018df4'));
INSERT OR IGNORE INTO ingredients (name, section, perishable, created_at) SELECT 'walnuts', 'Pantry', 0, unixepoch() * 1000 WHERE EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id IN ('484d04dc-edba-4d00-84a2-d3b2ee0a5f68'));
INSERT OR IGNORE INTO ingredients (name, section, perishable, created_at) SELECT 'cherry tomatoes', 'Produce', 1, unixepoch() * 1000 WHERE EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id IN ('484d04dc-edba-4d00-84a2-d3b2ee0a5f68'));
INSERT OR IGNORE INTO ingredients (name, section, perishable, created_at) SELECT 'fresh mozzarella', 'Dairy & Eggs', 1, unixepoch() * 1000 WHERE EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id IN ('484d04dc-edba-4d00-84a2-d3b2ee0a5f68'));
INSERT OR IGNORE INTO ingredients (name, section, perishable, created_at) SELECT 'fine sea salt', 'Pantry', 0, unixepoch() * 1000 WHERE EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id IN ('c8055750-a5d3-46d3-a171-85ee18f9c25c'));

UPDATE recipe_ingredients SET position = position + 1000 WHERE recipe_id = 'eef5669f-6dbd-4fb1-94ec-152f432cc6a8' AND EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = 'eef5669f-6dbd-4fb1-94ec-152f432cc6a8');
UPDATE recipe_ingredients SET position = 0, raw_text = '450 g 93/7 ground beef', ingredient_id = (SELECT id FROM ingredients WHERE name = 'lean ground beef'), quantity = 450, unit = 'g', note = '93/7', optional = 0, group_label = 'Seasoned beef'
  WHERE recipe_id = 'eef5669f-6dbd-4fb1-94ec-152f432cc6a8' AND position = 1000 AND EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = 'eef5669f-6dbd-4fb1-94ec-152f432cc6a8');
UPDATE recipe_ingredients SET position = 1, raw_text = '7 g tomato paste', ingredient_id = (SELECT id FROM ingredients WHERE name = 'tomato paste'), quantity = 7, unit = 'g', note = NULL, optional = 0, group_label = 'Seasoned beef'
  WHERE recipe_id = 'eef5669f-6dbd-4fb1-94ec-152f432cc6a8' AND position = 1001 AND EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = 'eef5669f-6dbd-4fb1-94ec-152f432cc6a8');
INSERT INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note, optional, group_label)
  SELECT 'eef5669f-6dbd-4fb1-94ec-152f432cc6a8', 2, '7 g salt', (SELECT id FROM ingredients WHERE name = 'kosher salt'), 7, 'g', NULL, 0, 'Seasoned beef' WHERE EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = 'eef5669f-6dbd-4fb1-94ec-152f432cc6a8');
INSERT INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note, optional, group_label)
  SELECT 'eef5669f-6dbd-4fb1-94ec-152f432cc6a8', 3, '3 g cumin', (SELECT id FROM ingredients WHERE name = 'ground cumin'), 3, 'g', NULL, 0, 'Seasoned beef' WHERE EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = 'eef5669f-6dbd-4fb1-94ec-152f432cc6a8');
INSERT INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note, optional, group_label)
  SELECT 'eef5669f-6dbd-4fb1-94ec-152f432cc6a8', 4, '3 g smoked paprika', (SELECT id FROM ingredients WHERE name = 'smoked paprika'), 3, 'g', NULL, 0, 'Seasoned beef' WHERE EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = 'eef5669f-6dbd-4fb1-94ec-152f432cc6a8');
INSERT INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note, optional, group_label)
  SELECT 'eef5669f-6dbd-4fb1-94ec-152f432cc6a8', 5, '2 g cayenne pepper', (SELECT id FROM ingredients WHERE name = 'cayenne pepper'), 2, 'g', NULL, 0, 'Seasoned beef' WHERE EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = 'eef5669f-6dbd-4fb1-94ec-152f432cc6a8');
UPDATE recipe_ingredients SET position = 6, raw_text = '50 g yogurt, non-fat, plain', ingredient_id = (SELECT id FROM ingredients WHERE name = 'plain non-fat yogurt'), quantity = 50, unit = 'g', note = NULL, optional = 0, group_label = 'Yogurt sauce'
  WHERE recipe_id = 'eef5669f-6dbd-4fb1-94ec-152f432cc6a8' AND position = 1002 AND EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = 'eef5669f-6dbd-4fb1-94ec-152f432cc6a8');
UPDATE recipe_ingredients SET position = 7, raw_text = '15 g green chile sauce', ingredient_id = (SELECT id FROM ingredients WHERE name = 'green chile sauce'), quantity = 15, unit = 'g', note = NULL, optional = 0, group_label = 'Yogurt sauce'
  WHERE recipe_id = 'eef5669f-6dbd-4fb1-94ec-152f432cc6a8' AND position = 1003 AND EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = 'eef5669f-6dbd-4fb1-94ec-152f432cc6a8');
INSERT INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note, optional, group_label)
  SELECT 'eef5669f-6dbd-4fb1-94ec-152f432cc6a8', 8, 'Lime juice, a drizzle', (SELECT id FROM ingredients WHERE name = 'lime juice'), NULL, NULL, 'a drizzle', 0, 'Yogurt sauce' WHERE EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = 'eef5669f-6dbd-4fb1-94ec-152f432cc6a8');
UPDATE recipe_ingredients SET position = 9, raw_text = 'Tortilla chips, about 10 for serving', ingredient_id = (SELECT id FROM ingredients WHERE name = 'tortilla chips'), quantity = NULL, unit = NULL, note = 'about 10, for serving', optional = 0, group_label = 'Bowl components'
  WHERE recipe_id = 'eef5669f-6dbd-4fb1-94ec-152f432cc6a8' AND position = 1005 AND EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = 'eef5669f-6dbd-4fb1-94ec-152f432cc6a8');
INSERT INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note, optional, group_label)
  SELECT 'eef5669f-6dbd-4fb1-94ec-152f432cc6a8', 10, '30 g Monterey Jack cheese', (SELECT id FROM ingredients WHERE name = 'monterey jack cheese'), 30, 'g', NULL, 0, 'Bowl components' WHERE EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = 'eef5669f-6dbd-4fb1-94ec-152f432cc6a8');
INSERT INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note, optional, group_label)
  SELECT 'eef5669f-6dbd-4fb1-94ec-152f432cc6a8', 11, 'Red onion, diced', (SELECT id FROM ingredients WHERE name = 'red onion'), NULL, NULL, 'diced', 0, 'Bowl components' WHERE EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = 'eef5669f-6dbd-4fb1-94ec-152f432cc6a8');
INSERT INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note, optional, group_label)
  SELECT 'eef5669f-6dbd-4fb1-94ec-152f432cc6a8', 12, 'Pickled jalapeños, diced', (SELECT id FROM ingredients WHERE name = 'pickled jalapeños'), NULL, NULL, 'diced', 0, 'Bowl components' WHERE EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = 'eef5669f-6dbd-4fb1-94ec-152f432cc6a8');
UPDATE recipe_ingredients SET position = 13, raw_text = 'Romaine lettuce, chopped', ingredient_id = (SELECT id FROM ingredients WHERE name = 'romaine lettuce'), quantity = NULL, unit = NULL, note = 'chopped', optional = 0, group_label = 'Bowl components'
  WHERE recipe_id = 'eef5669f-6dbd-4fb1-94ec-152f432cc6a8' AND position = 1004 AND EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = 'eef5669f-6dbd-4fb1-94ec-152f432cc6a8');
UPDATE recipes SET instructions = '[{"title":"Brown the beef","text":"In a pan, add the ground beef, salt, and spices. Use a wooden spoon or potato masher to break up the beef as it cooks over medium-high heat. Once the beef is well browned, add in the tomato paste along with a splash of water and mix until the beef is glazed.","ingredientRefs":[0,2,3,4,5,1]},{"title":"Make the sauce","text":"In a small bowl, mix together yogurt, green chile sauce, and lime juice until homogenous and desired spice/acidity is reached.","ingredientRefs":[6,7,8]},{"title":"Assemble the bowl","text":"Chop the veggies to your desired size, and grate the cheese. To assemble, add the lettuce as a base, then follow with 1/3 of the beef, grated cheese, pickled jalapeños, red onion, and the green chile yogurt sauce. Mix it all up and then eat it with a serving of tortilla chips.","ingredientRefs":[13,10,12,11,9]}]',
    servings = 3,
    notes = CASE WHEN notes IS NULL OR trim(notes) = '' THEN 'Steps, servings and ingredients from ethanchlebowski.com, imported 2026-12.' ELSE notes || char(10) || char(10) || 'Steps, servings and ingredients from ethanchlebowski.com, imported 2026-12.' END,
    updated_at = unixepoch() * 1000
  WHERE id = 'eef5669f-6dbd-4fb1-94ec-152f432cc6a8' AND EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = 'eef5669f-6dbd-4fb1-94ec-152f432cc6a8');
UPDATE recipe_amount_estimates SET lines = '[]', recipe_updated_at = (SELECT updated_at FROM recipes WHERE id = 'eef5669f-6dbd-4fb1-94ec-152f432cc6a8')
  WHERE recipe_id = 'eef5669f-6dbd-4fb1-94ec-152f432cc6a8' AND EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = 'eef5669f-6dbd-4fb1-94ec-152f432cc6a8');

UPDATE recipe_ingredients SET position = position + 1000 WHERE recipe_id = 'b3804a45-a3c5-4967-8425-d09a67018df4' AND EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = 'b3804a45-a3c5-4967-8425-d09a67018df4');
INSERT INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note, optional, group_label)
  SELECT 'b3804a45-a3c5-4967-8425-d09a67018df4', 0, '1/2 cup plain yogurt, full fat', (SELECT id FROM ingredients WHERE name = 'plain whole milk yogurt'), 0.5, 'cup', 'full fat', 0, 'Marinade' WHERE EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = 'b3804a45-a3c5-4967-8425-d09a67018df4');
INSERT INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note, optional, group_label)
  SELECT 'b3804a45-a3c5-4967-8425-d09a67018df4', 1, '1 tbsp lemon juice', (SELECT id FROM ingredients WHERE name = 'lemon juice'), 1, 'tbsp', NULL, 0, 'Marinade' WHERE EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = 'b3804a45-a3c5-4967-8425-d09a67018df4');
INSERT INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note, optional, group_label)
  SELECT 'b3804a45-a3c5-4967-8425-d09a67018df4', 2, '1 tsp turmeric powder', (SELECT id FROM ingredients WHERE name = 'ground turmeric'), 1, 'tsp', NULL, 0, 'Marinade' WHERE EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = 'b3804a45-a3c5-4967-8425-d09a67018df4');
INSERT INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note, optional, group_label)
  SELECT 'b3804a45-a3c5-4967-8425-d09a67018df4', 3, '2 tsp garam masala', (SELECT id FROM ingredients WHERE name = 'garam masala'), 2, 'tsp', NULL, 0, 'Marinade' WHERE EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = 'b3804a45-a3c5-4967-8425-d09a67018df4');
INSERT INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note, optional, group_label)
  SELECT 'b3804a45-a3c5-4967-8425-d09a67018df4', 4, '1/2 tsp chili powder or cayenne pepper', (SELECT id FROM ingredients WHERE name = 'chili powder'), 0.5, 'tsp', 'or cayenne pepper', 0, 'Marinade' WHERE EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = 'b3804a45-a3c5-4967-8425-d09a67018df4');
INSERT INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note, optional, group_label)
  SELECT 'b3804a45-a3c5-4967-8425-d09a67018df4', 5, '1 tsp ground cumin', (SELECT id FROM ingredients WHERE name = 'ground cumin'), 1, 'tsp', NULL, 0, 'Marinade' WHERE EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = 'b3804a45-a3c5-4967-8425-d09a67018df4');
INSERT INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note, optional, group_label)
  SELECT 'b3804a45-a3c5-4967-8425-d09a67018df4', 6, '1 tbsp ginger, freshly grated', (SELECT id FROM ingredients WHERE name = 'ginger'), 1, 'tbsp', 'freshly grated', 0, 'Marinade' WHERE EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = 'b3804a45-a3c5-4967-8425-d09a67018df4');
INSERT INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note, optional, group_label)
  SELECT 'b3804a45-a3c5-4967-8425-d09a67018df4', 7, '2 cloves garlic, crushed', (SELECT id FROM ingredients WHERE name = 'garlic'), 2, 'clove', 'crushed', 0, 'Marinade' WHERE EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = 'b3804a45-a3c5-4967-8425-d09a67018df4');
UPDATE recipe_ingredients SET position = 8, raw_text = '1 1/2 lb chicken thigh fillets, cut into bite-size pieces', ingredient_id = (SELECT id FROM ingredients WHERE name = 'chicken thighs'), quantity = 1.5, unit = 'lb', note = 'cut into bite-size pieces', optional = 0, group_label = 'Marinade'
  WHERE recipe_id = 'b3804a45-a3c5-4967-8425-d09a67018df4' AND position = 1002 AND EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = 'b3804a45-a3c5-4967-8425-d09a67018df4');
INSERT INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note, optional, group_label)
  SELECT 'b3804a45-a3c5-4967-8425-d09a67018df4', 9, '2 tbsp ghee or butter', (SELECT id FROM ingredients WHERE name = 'butter'), 2, 'tbsp', 'or ghee', 0, 'Curry' WHERE EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = 'b3804a45-a3c5-4967-8425-d09a67018df4');
INSERT INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note, optional, group_label)
  SELECT 'b3804a45-a3c5-4967-8425-d09a67018df4', 10, '1 cup tomato passata (tomato puree)', (SELECT id FROM ingredients WHERE name = 'tomato passata'), 1, 'cup', NULL, 0, 'Curry' WHERE EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = 'b3804a45-a3c5-4967-8425-d09a67018df4');
INSERT INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note, optional, group_label)
  SELECT 'b3804a45-a3c5-4967-8425-d09a67018df4', 11, '1 cup heavy cream', (SELECT id FROM ingredients WHERE name = 'heavy cream'), 1, 'cup', NULL, 0, 'Curry' WHERE EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = 'b3804a45-a3c5-4967-8425-d09a67018df4');
INSERT INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note, optional, group_label)
  SELECT 'b3804a45-a3c5-4967-8425-d09a67018df4', 12, '1 tbsp sugar', (SELECT id FROM ingredients WHERE name = 'granulated sugar'), 1, 'tbsp', NULL, 0, 'Curry' WHERE EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = 'b3804a45-a3c5-4967-8425-d09a67018df4');
INSERT INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note, optional, group_label)
  SELECT 'b3804a45-a3c5-4967-8425-d09a67018df4', 13, '1 1/4 tsp salt', (SELECT id FROM ingredients WHERE name = 'kosher salt'), 1.25, 'tsp', NULL, 0, 'Curry' WHERE EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = 'b3804a45-a3c5-4967-8425-d09a67018df4');
UPDATE recipe_ingredients SET position = 14, raw_text = 'Basmati rice or white rice', ingredient_id = (SELECT id FROM ingredients WHERE name = 'basmati rice'), quantity = NULL, unit = NULL, note = 'or white rice', optional = 0, group_label = 'To serve'
  WHERE recipe_id = 'b3804a45-a3c5-4967-8425-d09a67018df4' AND position = 1000 AND EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = 'b3804a45-a3c5-4967-8425-d09a67018df4');
INSERT INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note, optional, group_label)
  SELECT 'b3804a45-a3c5-4967-8425-d09a67018df4', 15, 'Cilantro', (SELECT id FROM ingredients WHERE name = 'cilantro'), NULL, NULL, NULL, 1, 'To serve' WHERE EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = 'b3804a45-a3c5-4967-8425-d09a67018df4');
UPDATE recipe_ingredients SET position = 16, raw_text = 'Naan', ingredient_id = (SELECT id FROM ingredients WHERE name = 'naan'), quantity = 4, unit = NULL, note = NULL, optional = 0, group_label = 'To serve'
  WHERE recipe_id = 'b3804a45-a3c5-4967-8425-d09a67018df4' AND position = 1001 AND EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = 'b3804a45-a3c5-4967-8425-d09a67018df4');
UPDATE recipes SET instructions = '[{"title":"Optional blitz","text":"For an extra smooth sauce, combine the marinade ingredients (except the chicken) in a food processor and blend until smooth. (I do not do this.)","ingredientRefs":[0,1,2,3,4,5,6,7]},{"title":"Marinade","text":"Combine the marinade ingredients with the chicken in a bowl. Cover and refrigerate overnight, or up to 24 hours (minimum 3 hours).","ingredientRefs":[8,0,1,2,3,4,5,6,7]},{"title":"Cook chicken","text":"Heat the ghee (butter or oil) over high heat in a large fry pan. Take the chicken out of the marinade but do not wipe or shake off the marinade from the chicken (but don''t pour the marinade left in the bowl into the fry pan).","ingredientRefs":[9,8]},{"title":null,"text":"Place chicken in the fry pan and cook for around 3 minutes, or until the chicken is white all over (it doesn''t really brown because of the marinade).","ingredientRefs":[8]},{"title":"Sauce","text":"Add the tomato passata, cream, sugar and salt. Also add any remaining marinade left in the bowl. Turn down to low and simmer for 20 minutes. Do a taste test to see if it needs more salt.","ingredientRefs":[10,11,12,13]},{"title":null,"text":"Garnish with coriander/cilantro leaves if using. Serve with basmati rice.","ingredientRefs":[15,14,16]}]',
    servings = 3,
    notes = CASE WHEN notes IS NULL OR trim(notes) = '' THEN 'Steps, servings and ingredients from recipetineats.com, imported 2026-12.' ELSE notes || char(10) || char(10) || 'Steps, servings and ingredients from recipetineats.com, imported 2026-12.' END,
    updated_at = unixepoch() * 1000
  WHERE id = 'b3804a45-a3c5-4967-8425-d09a67018df4' AND EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = 'b3804a45-a3c5-4967-8425-d09a67018df4');
UPDATE recipe_amount_estimates SET lines = '[{"position":16,"quantity":4,"unit":null}]', recipe_updated_at = (SELECT updated_at FROM recipes WHERE id = 'b3804a45-a3c5-4967-8425-d09a67018df4')
  WHERE recipe_id = 'b3804a45-a3c5-4967-8425-d09a67018df4' AND EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = 'b3804a45-a3c5-4967-8425-d09a67018df4');

UPDATE recipe_ingredients SET position = position + 1000 WHERE recipe_id = '484d04dc-edba-4d00-84a2-d3b2ee0a5f68' AND EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = '484d04dc-edba-4d00-84a2-d3b2ee0a5f68');
INSERT INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note, optional, group_label)
  SELECT '484d04dc-edba-4d00-84a2-d3b2ee0a5f68', 0, 'Kosher salt', (SELECT id FROM ingredients WHERE name = 'kosher salt'), NULL, NULL, NULL, 0, NULL WHERE EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = '484d04dc-edba-4d00-84a2-d3b2ee0a5f68');
UPDATE recipe_ingredients SET position = 1, raw_text = '1 lb dry pasta', ingredient_id = (SELECT id FROM ingredients WHERE name = 'pasta'), quantity = 1, unit = 'lb', note = NULL, optional = 0, group_label = NULL
  WHERE recipe_id = '484d04dc-edba-4d00-84a2-d3b2ee0a5f68' AND position = 1000 AND EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = '484d04dc-edba-4d00-84a2-d3b2ee0a5f68');
INSERT INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note, optional, group_label)
  SELECT '484d04dc-edba-4d00-84a2-d3b2ee0a5f68', 2, '1 tbsp extra-virgin olive oil', (SELECT id FROM ingredients WHERE name = 'olive oil'), 1, 'tbsp', 'for the chicken', 0, NULL WHERE EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = '484d04dc-edba-4d00-84a2-d3b2ee0a5f68');
UPDATE recipe_ingredients SET position = 3, raw_text = '1 lb boneless skinless chicken breasts', ingredient_id = (SELECT id FROM ingredients WHERE name = 'chicken breast'), quantity = 1, unit = 'lb', note = 'boneless, skinless', optional = 0, group_label = NULL
  WHERE recipe_id = '484d04dc-edba-4d00-84a2-d3b2ee0a5f68' AND position = 1002 AND EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = '484d04dc-edba-4d00-84a2-d3b2ee0a5f68');
UPDATE recipe_ingredients SET position = 4, raw_text = '2 cups chopped kale', ingredient_id = (SELECT id FROM ingredients WHERE name = 'kale'), quantity = 2, unit = 'cup', note = 'chopped', optional = 0, group_label = NULL
  WHERE recipe_id = '484d04dc-edba-4d00-84a2-d3b2ee0a5f68' AND position = 1001 AND EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = '484d04dc-edba-4d00-84a2-d3b2ee0a5f68');
UPDATE recipe_ingredients SET position = 5, raw_text = '1 cup fresh basil, plus more for garnish', ingredient_id = (SELECT id FROM ingredients WHERE name = 'basil'), quantity = 1, unit = 'cup', note = 'plus more for garnish', optional = 0, group_label = NULL
  WHERE recipe_id = '484d04dc-edba-4d00-84a2-d3b2ee0a5f68' AND position = 1004 AND EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = '484d04dc-edba-4d00-84a2-d3b2ee0a5f68');
INSERT INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note, optional, group_label)
  SELECT '484d04dc-edba-4d00-84a2-d3b2ee0a5f68', 6, '1/2 cup chopped walnuts', (SELECT id FROM ingredients WHERE name = 'walnuts'), 0.5, 'cup', 'chopped', 0, NULL WHERE EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = '484d04dc-edba-4d00-84a2-d3b2ee0a5f68');
INSERT INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note, optional, group_label)
  SELECT '484d04dc-edba-4d00-84a2-d3b2ee0a5f68', 7, '1/2 cup extra-virgin olive oil', (SELECT id FROM ingredients WHERE name = 'olive oil'), 0.5, 'cup', 'for the pesto', 0, NULL WHERE EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = '484d04dc-edba-4d00-84a2-d3b2ee0a5f68');
UPDATE recipe_ingredients SET position = 8, raw_text = '2/3 cup freshly grated Parmesan, plus more for garnish', ingredient_id = (SELECT id FROM ingredients WHERE name = 'shredded parmesan'), quantity = 0.667, unit = 'cup', note = 'plus more for garnish', optional = 0, group_label = NULL
  WHERE recipe_id = '484d04dc-edba-4d00-84a2-d3b2ee0a5f68' AND position = 1005 AND EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = '484d04dc-edba-4d00-84a2-d3b2ee0a5f68');
UPDATE recipe_ingredients SET position = 9, raw_text = '3 cloves garlic, minced', ingredient_id = (SELECT id FROM ingredients WHERE name = 'garlic'), quantity = 3, unit = 'clove', note = 'minced', optional = 0, group_label = NULL
  WHERE recipe_id = '484d04dc-edba-4d00-84a2-d3b2ee0a5f68' AND position = 1003 AND EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = '484d04dc-edba-4d00-84a2-d3b2ee0a5f68');
INSERT INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note, optional, group_label)
  SELECT '484d04dc-edba-4d00-84a2-d3b2ee0a5f68', 10, 'Juice of 1 lemon', (SELECT id FROM ingredients WHERE name = 'lemons'), 1, NULL, 'juiced', 0, NULL WHERE EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = '484d04dc-edba-4d00-84a2-d3b2ee0a5f68');
INSERT INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note, optional, group_label)
  SELECT '484d04dc-edba-4d00-84a2-d3b2ee0a5f68', 11, '1 cup cherry tomatoes, halved', (SELECT id FROM ingredients WHERE name = 'cherry tomatoes'), 1, 'cup', 'halved', 0, NULL WHERE EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = '484d04dc-edba-4d00-84a2-d3b2ee0a5f68');
INSERT INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note, optional, group_label)
  SELECT '484d04dc-edba-4d00-84a2-d3b2ee0a5f68', 12, '1 cup small fresh mozzarella balls', (SELECT id FROM ingredients WHERE name = 'fresh mozzarella'), 1, 'cup', 'small balls', 0, NULL WHERE EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = '484d04dc-edba-4d00-84a2-d3b2ee0a5f68');
UPDATE recipes SET instructions = '[{"title":null,"text":"In a large pot of salted boiling water, cook pasta according to package directions until al dente. Drain and return to pot.","ingredientRefs":[0,1]},{"title":null,"text":"In a grill pan (or a large skillet), heat olive oil over medium-high heat. Season both sides of chicken with salt and pepper then add to skillet. Cook until golden and seared on both sides, about 8 minutes per side. Let rest for 10 minutes, then slice into 1/2\" pieces.","ingredientRefs":[2,3,0]},{"title":"Make pesto","text":"Combine kale, basil, and walnuts in a food processor. Pulse until greens and nuts are finely chopped. Scrape down the sides, then add olive oil, Parmesan, garlic, and lemon juice and season with salt. Pulse until blended.","ingredientRefs":[4,5,6,7,8,9,10,0]},{"title":null,"text":"Pour pesto over pasta, then add tomatoes and mozzarella and toss until combined. Top with sliced chicken.","ingredientRefs":[11,12]},{"title":null,"text":"Serve with more basil and Parmesan.","ingredientRefs":[5,8]}]',
    servings = 4,
    notes = CASE WHEN notes IS NULL OR trim(notes) = '' THEN 'Steps, servings and ingredients from delish.com, imported 2026-12.' ELSE notes || char(10) || char(10) || 'Steps, servings and ingredients from delish.com, imported 2026-12.' END,
    updated_at = unixepoch() * 1000
  WHERE id = '484d04dc-edba-4d00-84a2-d3b2ee0a5f68' AND EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = '484d04dc-edba-4d00-84a2-d3b2ee0a5f68');
UPDATE recipe_amount_estimates SET lines = '[]', recipe_updated_at = (SELECT updated_at FROM recipes WHERE id = '484d04dc-edba-4d00-84a2-d3b2ee0a5f68')
  WHERE recipe_id = '484d04dc-edba-4d00-84a2-d3b2ee0a5f68' AND EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = '484d04dc-edba-4d00-84a2-d3b2ee0a5f68');

UPDATE recipe_ingredients SET position = position + 1000 WHERE recipe_id = 'c8055750-a5d3-46d3-a171-85ee18f9c25c' AND EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = 'c8055750-a5d3-46d3-a171-85ee18f9c25c');
UPDATE recipe_ingredients SET position = 0, raw_text = '1 1/2 cups all-purpose flour, spooned and leveled', ingredient_id = (SELECT id FROM ingredients WHERE name = 'all-purpose flour'), quantity = 1.5, unit = 'cup', note = 'spooned and leveled', optional = 0, group_label = NULL
  WHERE recipe_id = 'c8055750-a5d3-46d3-a171-85ee18f9c25c' AND position = 1000 AND EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = 'c8055750-a5d3-46d3-a171-85ee18f9c25c');
UPDATE recipe_ingredients SET position = 1, raw_text = '3/4 cup granulated sugar, plus 1 tbsp for the tops', ingredient_id = (SELECT id FROM ingredients WHERE name = 'granulated sugar'), quantity = 0.75, unit = 'cup', note = 'plus 1 tbsp for the tops', optional = 0, group_label = NULL
  WHERE recipe_id = 'c8055750-a5d3-46d3-a171-85ee18f9c25c' AND position = 1001 AND EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = 'c8055750-a5d3-46d3-a171-85ee18f9c25c');
INSERT INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note, optional, group_label)
  SELECT 'c8055750-a5d3-46d3-a171-85ee18f9c25c', 2, '2 tsp aluminum-free baking powder', (SELECT id FROM ingredients WHERE name = 'baking powder'), 2, 'tsp', NULL, 0, NULL WHERE EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = 'c8055750-a5d3-46d3-a171-85ee18f9c25c');
INSERT INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note, optional, group_label)
  SELECT 'c8055750-a5d3-46d3-a171-85ee18f9c25c', 3, '1/4 tsp fine sea salt', (SELECT id FROM ingredients WHERE name = 'fine sea salt'), 0.25, 'tsp', NULL, 0, NULL WHERE EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = 'c8055750-a5d3-46d3-a171-85ee18f9c25c');
INSERT INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note, optional, group_label)
  SELECT 'c8055750-a5d3-46d3-a171-85ee18f9c25c', 4, '1/3 cup vegetable, safflower or avocado oil', (SELECT id FROM ingredients WHERE name = 'vegetable oil'), 0.333, 'cup', NULL, 0, NULL WHERE EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = 'c8055750-a5d3-46d3-a171-85ee18f9c25c');
UPDATE recipe_ingredients SET position = 5, raw_text = '1 large egg', ingredient_id = (SELECT id FROM ingredients WHERE name = 'eggs'), quantity = 1, unit = NULL, note = 'large', optional = 0, group_label = NULL
  WHERE recipe_id = 'c8055750-a5d3-46d3-a171-85ee18f9c25c' AND position = 1002 AND EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = 'c8055750-a5d3-46d3-a171-85ee18f9c25c');
UPDATE recipe_ingredients SET position = 6, raw_text = '1/3 cup milk or non-dairy milk, plus more as needed', ingredient_id = (SELECT id FROM ingredients WHERE name = 'milk'), quantity = 0.333, unit = 'cup', note = 'plus more as needed', optional = 0, group_label = NULL
  WHERE recipe_id = 'c8055750-a5d3-46d3-a171-85ee18f9c25c' AND position = 1003 AND EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = 'c8055750-a5d3-46d3-a171-85ee18f9c25c');
UPDATE recipe_ingredients SET position = 7, raw_text = '1 1/2 tsp vanilla extract', ingredient_id = (SELECT id FROM ingredients WHERE name = 'vanilla extract'), quantity = 1.5, unit = 'tsp', note = NULL, optional = 0, group_label = NULL
  WHERE recipe_id = 'c8055750-a5d3-46d3-a171-85ee18f9c25c' AND position = 1004 AND EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = 'c8055750-a5d3-46d3-a171-85ee18f9c25c');
UPDATE recipe_ingredients SET position = 8, raw_text = '6 to 8 oz fresh or frozen blueberries (heaped 1 cup)', ingredient_id = (SELECT id FROM ingredients WHERE name = 'blueberries'), quantity = 6, unit = 'oz', note = 'fresh or frozen', optional = 0, group_label = NULL
  WHERE recipe_id = 'c8055750-a5d3-46d3-a171-85ee18f9c25c' AND position = 1005 AND EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = 'c8055750-a5d3-46d3-a171-85ee18f9c25c');
UPDATE recipes SET instructions = '[{"title":null,"text":"Preheat the oven to 400°F (200°C). Line a muffin pan with paper liners (8 for big muffins, 10 for standard, or 22 for mini muffins). Lightly grease or spray the tops of the muffin tin with oil to prevent the oversized tops from sticking (high-quality nonstick pans may not require this).","ingredientRefs":[]},{"title":null,"text":"In a large bowl, whisk the flour, sugar, baking powder, and salt until well blended.","ingredientRefs":[0,1,2,3]},{"title":null,"text":"Choose a measuring jug that holds at least 1 cup. Add the oil to the jug, and then crack in the egg. Pour in enough milk to reach the 1-cup line on the jug (about 1/3 cup of milk). Add the vanilla extract and whisk until everything is combined.","ingredientRefs":[4,5,6,7]},{"title":null,"text":"Pour the wet ingredients into the bowl with the dry ingredients. Use a spoon or rubber spatula to stir gently until the batter comes together. Fold in the blueberries. Be careful not to overmix! The batter will be thick.","ingredientRefs":[8]},{"title":null,"text":"Divide the batter between muffin cups. If making big-topped muffins, the batter will come to the tops of the paper liners. Sprinkle a little sugar on top of each muffin.","ingredientRefs":[1]},{"title":null,"text":"Bake muffins for 15 to 20 minutes or until the tops are no longer wet and a toothpick inserted into the middle of a muffin comes out with crumbs, not wet batter. Transfer to a cooling rack.","ingredientRefs":[]}]',
    servings = 8,
    notes = CASE WHEN notes IS NULL OR trim(notes) = '' THEN 'Steps, servings and ingredients from inspiredtaste.net, imported 2026-12.' ELSE notes || char(10) || char(10) || 'Steps, servings and ingredients from inspiredtaste.net, imported 2026-12.' END,
    updated_at = unixepoch() * 1000
  WHERE id = 'c8055750-a5d3-46d3-a171-85ee18f9c25c' AND EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = 'c8055750-a5d3-46d3-a171-85ee18f9c25c');
UPDATE recipe_amount_estimates SET lines = '[]', recipe_updated_at = (SELECT updated_at FROM recipes WHERE id = 'c8055750-a5d3-46d3-a171-85ee18f9c25c')
  WHERE recipe_id = 'c8055750-a5d3-46d3-a171-85ee18f9c25c' AND EXISTS (SELECT 1 FROM _m0025 WHERE recipe_id = 'c8055750-a5d3-46d3-a171-85ee18f9c25c');

UPDATE recipes SET servings = 1, updated_at = unixepoch() * 1000 WHERE id = 'c5d4a40a-79a5-4b6c-8fa6-7e631a5bf776' AND servings IS NULL;
UPDATE recipes SET servings = 1, updated_at = unixepoch() * 1000 WHERE id = '0032a303-2b1b-4637-aa21-8f2f11dc6697' AND servings IS NULL;

DROP TABLE _m0025;
