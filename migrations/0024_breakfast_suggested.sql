-- Breakfast follow-up (wiki/chef/breakfast.md): data only, safe to re-run. Like 0023, the
-- new rows wait on production's recipes, so a fresh database (tests) stays empty.

INSERT OR IGNORE INTO recipe_tags (recipe_id, tag)
  SELECT id, 'suggested' FROM recipes WHERE id IN ('93cc44af-7aea-40f0-a61f-0cd9a5b2f480', '3c0fb614-910e-4bbc-9fc2-cffd0ec74f9f', 'fe7f6029-438a-4097-981b-dc84df12a780', '2c2d1e7d-1307-43b9-bede-6fe552cfc618', '177b5d75-9edf-4b60-a379-4b000b76c5f1', '7e89db58-ca39-4c26-bf3c-9604ff7506e1');

INSERT OR IGNORE INTO ingredients (name, section, perishable, created_at) SELECT 'ground coffee', 'Pantry', 0, unixepoch() * 1000 WHERE EXISTS (SELECT 1 FROM recipes WHERE title = 'Biscuits and Gravy' AND archived_at IS NULL);
INSERT OR IGNORE INTO ingredients (name, section, perishable, created_at) SELECT 'almond milk', 'Dairy & Eggs', 1, unixepoch() * 1000 WHERE EXISTS (SELECT 1 FROM recipes WHERE title = 'Biscuits and Gravy' AND archived_at IS NULL);
INSERT OR IGNORE INTO ingredients (name, section, perishable, created_at) SELECT 'brown sugar', 'Pantry', 0, unixepoch() * 1000 WHERE EXISTS (SELECT 1 FROM recipes WHERE title = 'Biscuits and Gravy' AND archived_at IS NULL);
INSERT OR IGNORE INTO ingredients (name, section, perishable, created_at) SELECT 'cinnamon', 'Pantry', 0, unixepoch() * 1000 WHERE EXISTS (SELECT 1 FROM recipes WHERE title = 'Biscuits and Gravy' AND archived_at IS NULL);

INSERT OR IGNORE INTO recipes (id, title, description, icon, servings, prep_minutes, instructions, created_at, updated_at)
  SELECT '6e0da3f1-efe5-4a8e-a430-7af40ba85800', 'Iced Shaken Espresso', 'Cold brew made on Sunday, shaken with brown sugar syrup and poured over ice and almond milk. Two minutes on a weekday, and the coffee half of a Dunkin run.', '☕', 8, 10, '[{"title": "Make the cold brew", "text": "On Sunday, stir the coffee into 6 cups of cold water in a pitcher. Cover and leave on the counter 12 to 18 hours.", "ingredientRefs": [0]}, {"title": "Strain", "text": "Strain through a sieve lined with a paper towel into a jar. It keeps 10 days in the fridge.", "ingredientRefs": []}, {"title": "Make the syrup", "text": "Simmer the brown sugar, cinnamon and 1/2 cup water until the sugar dissolves, about 2 minutes. Cool and keep it in a jar in the fridge.", "ingredientRefs": [2, 3]}, {"title": "On the day", "text": "In a jar with a lid, shake 1/2 cup cold brew, 1 tbsp syrup and a handful of ice hard for 15 seconds, until foamy. Pour into a glass of ice and top with 1/2 cup almond milk.", "ingredientRefs": [1]}]', unixepoch() * 1000, unixepoch() * 1000 WHERE EXISTS (SELECT 1 FROM recipes WHERE title = 'Biscuits and Gravy' AND archived_at IS NULL);
INSERT OR IGNORE INTO recipe_tags (recipe_id, tag) SELECT id, 'breakfast' FROM recipes WHERE id = '6e0da3f1-efe5-4a8e-a430-7af40ba85800';
INSERT OR IGNORE INTO recipe_tags (recipe_id, tag) SELECT id, 'make-ahead' FROM recipes WHERE id = '6e0da3f1-efe5-4a8e-a430-7af40ba85800';
INSERT OR IGNORE INTO recipe_tags (recipe_id, tag) SELECT id, 'suggested' FROM recipes WHERE id = '6e0da3f1-efe5-4a8e-a430-7af40ba85800';
INSERT OR IGNORE INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note, optional)
  SELECT id, 0, '1 1/2 cups coarse ground coffee', (SELECT id FROM ingredients WHERE name = 'ground coffee'), 1.5, 'cup', 'coarse', 0 FROM recipes WHERE id = '6e0da3f1-efe5-4a8e-a430-7af40ba85800';
INSERT OR IGNORE INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note, optional)
  SELECT id, 1, '4 cups almond milk', (SELECT id FROM ingredients WHERE name = 'almond milk'), 4, 'cup', NULL, 0 FROM recipes WHERE id = '6e0da3f1-efe5-4a8e-a430-7af40ba85800';
INSERT OR IGNORE INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note, optional)
  SELECT id, 2, '1/2 cup brown sugar', (SELECT id FROM ingredients WHERE name = 'brown sugar'), 0.5, 'cup', NULL, 0 FROM recipes WHERE id = '6e0da3f1-efe5-4a8e-a430-7af40ba85800';
INSERT OR IGNORE INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note, optional)
  SELECT id, 3, '1 tsp cinnamon', (SELECT id FROM ingredients WHERE name = 'cinnamon'), 1, 'tsp', NULL, 1 FROM recipes WHERE id = '6e0da3f1-efe5-4a8e-a430-7af40ba85800';

UPDATE household_settings
  SET value = json_set(value, '$.weekday[#]', '6e0da3f1-efe5-4a8e-a430-7af40ba85800'), updated_at = unixepoch() * 1000
  WHERE key = 'breakfast_lists'
    AND EXISTS (SELECT 1 FROM recipes WHERE id = '6e0da3f1-efe5-4a8e-a430-7af40ba85800')
    AND json_array_length(value, '$.weekday') < 20
    AND NOT EXISTS (SELECT 1 FROM json_each(household_settings.value, '$.weekday') WHERE json_each.value = '6e0da3f1-efe5-4a8e-a430-7af40ba85800');

UPDATE recipes
  SET notes = CASE WHEN notes IS NULL OR trim(notes) = '' THEN 'Weekday breakfasts: bake a double batch on Sunday, cut the extra into squares, and freeze them flat in a bag. Toast a square from frozen, about 2 minutes.' ELSE notes || char(10) || char(10) || 'Weekday breakfasts: bake a double batch on Sunday, cut the extra into squares, and freeze them flat in a bag. Toast a square from frozen, about 2 minutes.' END,
      updated_at = unixepoch() * 1000
  WHERE title = 'Sheet Pan Pancakes' AND archived_at IS NULL
    AND (notes IS NULL OR instr(notes, 'Weekday breakfasts: bake a double batch on Sunday, cut the extra into squares, and freeze them flat in a bag. Toast a square from frozen, about 2 minutes.') = 0);
