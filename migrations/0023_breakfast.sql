-- Breakfast (wiki/chef/breakfast.md): data only, safe to re-run. Every write
-- waits on production's recipes, so a fresh database (tests) stays empty.

INSERT OR IGNORE INTO ingredients (name, section, perishable, created_at) SELECT 'maple breakfast sausage', 'Meat & Seafood', 1, unixepoch() * 1000 WHERE EXISTS (SELECT 1 FROM recipes WHERE title = 'Biscuits and Gravy' AND archived_at IS NULL);
INSERT OR IGNORE INTO ingredients (name, section, perishable, created_at) SELECT 'eggs', 'Dairy & Eggs', 1, unixepoch() * 1000 WHERE EXISTS (SELECT 1 FROM recipes WHERE title = 'Biscuits and Gravy' AND archived_at IS NULL);
INSERT OR IGNORE INTO ingredients (name, section, perishable, created_at) SELECT 'milk', 'Dairy & Eggs', 1, unixepoch() * 1000 WHERE EXISTS (SELECT 1 FROM recipes WHERE title = 'Biscuits and Gravy' AND archived_at IS NULL);
INSERT OR IGNORE INTO ingredients (name, section, perishable, created_at) SELECT 'frozen diced potatoes', 'Frozen', 0, unixepoch() * 1000 WHERE EXISTS (SELECT 1 FROM recipes WHERE title = 'Biscuits and Gravy' AND archived_at IS NULL);
INSERT OR IGNORE INTO ingredients (name, section, perishable, created_at) SELECT 'shredded mexican cheese', 'Dairy & Eggs', 1, unixepoch() * 1000 WHERE EXISTS (SELECT 1 FROM recipes WHERE title = 'Biscuits and Gravy' AND archived_at IS NULL);
INSERT OR IGNORE INTO ingredients (name, section, perishable, created_at) SELECT 'flour tortillas', 'Bakery', 1, unixepoch() * 1000 WHERE EXISTS (SELECT 1 FROM recipes WHERE title = 'Biscuits and Gravy' AND archived_at IS NULL);
INSERT OR IGNORE INTO ingredients (name, section, perishable, created_at) SELECT 'salsa', 'Pantry', 0, unixepoch() * 1000 WHERE EXISTS (SELECT 1 FROM recipes WHERE title = 'Biscuits and Gravy' AND archived_at IS NULL);
INSERT OR IGNORE INTO ingredients (name, section, perishable, created_at) SELECT 'butter', 'Dairy & Eggs', 1, unixepoch() * 1000 WHERE EXISTS (SELECT 1 FROM recipes WHERE title = 'Biscuits and Gravy' AND archived_at IS NULL);
INSERT OR IGNORE INTO ingredients (name, section, perishable, created_at) SELECT 'kosher salt', 'Pantry', 0, unixepoch() * 1000 WHERE EXISTS (SELECT 1 FROM recipes WHERE title = 'Biscuits and Gravy' AND archived_at IS NULL);
INSERT OR IGNORE INTO ingredients (name, section, perishable, created_at) SELECT 'black pepper', 'Pantry', 0, unixepoch() * 1000 WHERE EXISTS (SELECT 1 FROM recipes WHERE title = 'Biscuits and Gravy' AND archived_at IS NULL);
INSERT OR IGNORE INTO ingredients (name, section, perishable, created_at) SELECT 'english muffins', 'Bakery', 1, unixepoch() * 1000 WHERE EXISTS (SELECT 1 FROM recipes WHERE title = 'Biscuits and Gravy' AND archived_at IS NULL);
INSERT OR IGNORE INTO ingredients (name, section, perishable, created_at) SELECT 'cheddar cheese slices', 'Dairy & Eggs', 1, unixepoch() * 1000 WHERE EXISTS (SELECT 1 FROM recipes WHERE title = 'Biscuits and Gravy' AND archived_at IS NULL);
INSERT OR IGNORE INTO ingredients (name, section, perishable, created_at) SELECT 'cottage cheese', 'Dairy & Eggs', 1, unixepoch() * 1000 WHERE EXISTS (SELECT 1 FROM recipes WHERE title = 'Biscuits and Gravy' AND archived_at IS NULL);
INSERT OR IGNORE INTO ingredients (name, section, perishable, created_at) SELECT 'cheddar cheese', 'Dairy & Eggs', 1, unixepoch() * 1000 WHERE EXISTS (SELECT 1 FROM recipes WHERE title = 'Biscuits and Gravy' AND archived_at IS NULL);
INSERT OR IGNORE INTO ingredients (name, section, perishable, created_at) SELECT 'bacon', 'Meat & Seafood', 1, unixepoch() * 1000 WHERE EXISTS (SELECT 1 FROM recipes WHERE title = 'Biscuits and Gravy' AND archived_at IS NULL);
INSERT OR IGNORE INTO ingredients (name, section, perishable, created_at) SELECT 'spinach', 'Produce', 1, unixepoch() * 1000 WHERE EXISTS (SELECT 1 FROM recipes WHERE title = 'Biscuits and Gravy' AND archived_at IS NULL);
INSERT OR IGNORE INTO ingredients (name, section, perishable, created_at) SELECT 'bananas', 'Produce', 1, unixepoch() * 1000 WHERE EXISTS (SELECT 1 FROM recipes WHERE title = 'Biscuits and Gravy' AND archived_at IS NULL);
INSERT OR IGNORE INTO ingredients (name, section, perishable, created_at) SELECT 'old fashioned oats', 'Pantry', 0, unixepoch() * 1000 WHERE EXISTS (SELECT 1 FROM recipes WHERE title = 'Biscuits and Gravy' AND archived_at IS NULL);
INSERT OR IGNORE INTO ingredients (name, section, perishable, created_at) SELECT 'baking powder', 'Pantry', 0, unixepoch() * 1000 WHERE EXISTS (SELECT 1 FROM recipes WHERE title = 'Biscuits and Gravy' AND archived_at IS NULL);
INSERT OR IGNORE INTO ingredients (name, section, perishable, created_at) SELECT 'cinnamon', 'Pantry', 0, unixepoch() * 1000 WHERE EXISTS (SELECT 1 FROM recipes WHERE title = 'Biscuits and Gravy' AND archived_at IS NULL);
INSERT OR IGNORE INTO ingredients (name, section, perishable, created_at) SELECT 'maple syrup', 'Pantry', 0, unixepoch() * 1000 WHERE EXISTS (SELECT 1 FROM recipes WHERE title = 'Biscuits and Gravy' AND archived_at IS NULL);
INSERT OR IGNORE INTO ingredients (name, section, perishable, created_at) SELECT 'chocolate chips', 'Pantry', 0, unixepoch() * 1000 WHERE EXISTS (SELECT 1 FROM recipes WHERE title = 'Biscuits and Gravy' AND archived_at IS NULL);
INSERT OR IGNORE INTO ingredients (name, section, perishable, created_at) SELECT 'bagels', 'Bakery', 1, unixepoch() * 1000 WHERE EXISTS (SELECT 1 FROM recipes WHERE title = 'Biscuits and Gravy' AND archived_at IS NULL);
INSERT OR IGNORE INTO ingredients (name, section, perishable, created_at) SELECT 'everything bagel seasoning', 'Pantry', 0, unixepoch() * 1000 WHERE EXISTS (SELECT 1 FROM recipes WHERE title = 'Biscuits and Gravy' AND archived_at IS NULL);

INSERT OR IGNORE INTO recipes (id, title, description, icon, servings, prep_minutes, instructions, created_at, updated_at)
  SELECT '93cc44af-7aea-40f0-a61f-0cd9a5b2f480', 'Freezer Breakfast Burritos', 'Sausage, egg, potato and cheese burritos rolled on Sunday and frozen. Two minutes in the microwave on a weekday.', '🌯', 10, 45, '[{"title": "Brown the sausage", "text": "Cook the sausage in a large skillet over medium-high heat, breaking it up, 8 to 10 minutes. Move it to a bowl.", "ingredientRefs": [0]}, {"title": "Crisp the potatoes", "text": "In the same pan, cook the potatoes until golden, about 10 minutes. Add them to the sausage.", "ingredientRefs": [3]}, {"title": "Scramble the eggs", "text": "Whisk the eggs with the milk, salt and pepper. Melt the butter over medium-low heat and scramble until just set.", "ingredientRefs": [1, 2, 7, 8, 9]}, {"title": "Roll", "text": "Warm the tortillas. Fill each with sausage and potatoes, eggs, cheese and a spoon of salsa. Fold in the sides and roll tight.", "ingredientRefs": [4, 5, 6]}, {"title": "Freeze", "text": "Cool 10 minutes, wrap each in foil, and freeze in a bag. They keep 3 months.", "ingredientRefs": []}, {"title": "On the day", "text": "Unwrap, wrap in a damp paper towel, and microwave 2 minutes, turning halfway.", "ingredientRefs": []}]', unixepoch() * 1000, unixepoch() * 1000 WHERE EXISTS (SELECT 1 FROM recipes WHERE title = 'Biscuits and Gravy' AND archived_at IS NULL);
INSERT OR IGNORE INTO recipe_tags (recipe_id, tag) SELECT id, 'breakfast' FROM recipes WHERE id = '93cc44af-7aea-40f0-a61f-0cd9a5b2f480';
INSERT OR IGNORE INTO recipe_tags (recipe_id, tag) SELECT id, 'make-ahead' FROM recipes WHERE id = '93cc44af-7aea-40f0-a61f-0cd9a5b2f480';
INSERT OR IGNORE INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note)
  SELECT id, 0, '1 lb maple breakfast sausage', (SELECT id FROM ingredients WHERE name = 'maple breakfast sausage'), 1, 'lb', NULL FROM recipes WHERE id = '93cc44af-7aea-40f0-a61f-0cd9a5b2f480';
INSERT OR IGNORE INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note)
  SELECT id, 1, '12 eggs', (SELECT id FROM ingredients WHERE name = 'eggs'), 12, NULL, NULL FROM recipes WHERE id = '93cc44af-7aea-40f0-a61f-0cd9a5b2f480';
INSERT OR IGNORE INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note)
  SELECT id, 2, '1/4 cup milk', (SELECT id FROM ingredients WHERE name = 'milk'), 0.25, 'cup', NULL FROM recipes WHERE id = '93cc44af-7aea-40f0-a61f-0cd9a5b2f480';
INSERT OR IGNORE INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note)
  SELECT id, 3, '3 cups frozen diced potatoes', (SELECT id FROM ingredients WHERE name = 'frozen diced potatoes'), 3, 'cup', NULL FROM recipes WHERE id = '93cc44af-7aea-40f0-a61f-0cd9a5b2f480';
INSERT OR IGNORE INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note)
  SELECT id, 4, '2 cups shredded mexican cheese', (SELECT id FROM ingredients WHERE name = 'shredded mexican cheese'), 2, 'cup', NULL FROM recipes WHERE id = '93cc44af-7aea-40f0-a61f-0cd9a5b2f480';
INSERT OR IGNORE INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note)
  SELECT id, 5, '10 flour tortillas, burrito size', (SELECT id FROM ingredients WHERE name = 'flour tortillas'), 10, NULL, 'burrito size' FROM recipes WHERE id = '93cc44af-7aea-40f0-a61f-0cd9a5b2f480';
INSERT OR IGNORE INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note)
  SELECT id, 6, '1/2 cup salsa', (SELECT id FROM ingredients WHERE name = 'salsa'), 0.5, 'cup', NULL FROM recipes WHERE id = '93cc44af-7aea-40f0-a61f-0cd9a5b2f480';
INSERT OR IGNORE INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note)
  SELECT id, 7, '1 tbsp butter', (SELECT id FROM ingredients WHERE name = 'butter'), 1, 'tbsp', NULL FROM recipes WHERE id = '93cc44af-7aea-40f0-a61f-0cd9a5b2f480';
INSERT OR IGNORE INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note)
  SELECT id, 8, 'kosher salt', (SELECT id FROM ingredients WHERE name = 'kosher salt'), NULL, NULL, NULL FROM recipes WHERE id = '93cc44af-7aea-40f0-a61f-0cd9a5b2f480';
INSERT OR IGNORE INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note)
  SELECT id, 9, 'black pepper', (SELECT id FROM ingredients WHERE name = 'black pepper'), NULL, NULL, NULL FROM recipes WHERE id = '93cc44af-7aea-40f0-a61f-0cd9a5b2f480';

INSERT OR IGNORE INTO recipes (id, title, description, icon, servings, prep_minutes, instructions, created_at, updated_at)
  SELECT '3c0fb614-910e-4bbc-9fc2-cffd0ec74f9f', 'Sausage, Egg and Cheese English Muffins', 'A batch of 8 breakfast sandwiches made on Sunday and frozen. Two minutes in the microwave on a weekday.', '🥪', 8, 30, '[{"title": "Bake the eggs", "text": "Heat the oven to 350°F. Butter a 9×13 dish, crack in the eggs, break the yolks, season with salt and pepper, and bake 15 to 18 minutes until set. Cut into 8 squares.", "ingredientRefs": [1, 4, 5, 6]}, {"title": "Cook the patties", "text": "Shape the sausage into 8 thin patties, a little wider than the muffins, and cook 3 to 4 minutes a side.", "ingredientRefs": [2]}, {"title": "Build", "text": "Split the muffins. Layer a patty, an egg square and a slice of cheese in each.", "ingredientRefs": [0, 3]}, {"title": "Freeze", "text": "Wrap each in foil or plastic wrap and freeze in a bag. They keep 2 months.", "ingredientRefs": []}, {"title": "On the day", "text": "Unwrap, wrap in a paper towel, and microwave 90 seconds to 2 minutes.", "ingredientRefs": []}]', unixepoch() * 1000, unixepoch() * 1000 WHERE EXISTS (SELECT 1 FROM recipes WHERE title = 'Biscuits and Gravy' AND archived_at IS NULL);
INSERT OR IGNORE INTO recipe_tags (recipe_id, tag) SELECT id, 'breakfast' FROM recipes WHERE id = '3c0fb614-910e-4bbc-9fc2-cffd0ec74f9f';
INSERT OR IGNORE INTO recipe_tags (recipe_id, tag) SELECT id, 'make-ahead' FROM recipes WHERE id = '3c0fb614-910e-4bbc-9fc2-cffd0ec74f9f';
INSERT OR IGNORE INTO recipe_tags (recipe_id, tag) SELECT id, 'protein' FROM recipes WHERE id = '3c0fb614-910e-4bbc-9fc2-cffd0ec74f9f';
INSERT OR IGNORE INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note)
  SELECT id, 0, '8 english muffins', (SELECT id FROM ingredients WHERE name = 'english muffins'), 8, NULL, NULL FROM recipes WHERE id = '3c0fb614-910e-4bbc-9fc2-cffd0ec74f9f';
INSERT OR IGNORE INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note)
  SELECT id, 1, '8 eggs', (SELECT id FROM ingredients WHERE name = 'eggs'), 8, NULL, NULL FROM recipes WHERE id = '3c0fb614-910e-4bbc-9fc2-cffd0ec74f9f';
INSERT OR IGNORE INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note)
  SELECT id, 2, '1 lb maple breakfast sausage', (SELECT id FROM ingredients WHERE name = 'maple breakfast sausage'), 1, 'lb', NULL FROM recipes WHERE id = '3c0fb614-910e-4bbc-9fc2-cffd0ec74f9f';
INSERT OR IGNORE INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note)
  SELECT id, 3, '8 slices cheddar cheese', (SELECT id FROM ingredients WHERE name = 'cheddar cheese slices'), 8, 'slice', NULL FROM recipes WHERE id = '3c0fb614-910e-4bbc-9fc2-cffd0ec74f9f';
INSERT OR IGNORE INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note)
  SELECT id, 4, '1 tbsp butter', (SELECT id FROM ingredients WHERE name = 'butter'), 1, 'tbsp', NULL FROM recipes WHERE id = '3c0fb614-910e-4bbc-9fc2-cffd0ec74f9f';
INSERT OR IGNORE INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note)
  SELECT id, 5, 'kosher salt', (SELECT id FROM ingredients WHERE name = 'kosher salt'), NULL, NULL, NULL FROM recipes WHERE id = '3c0fb614-910e-4bbc-9fc2-cffd0ec74f9f';
INSERT OR IGNORE INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note)
  SELECT id, 6, 'black pepper', (SELECT id FROM ingredients WHERE name = 'black pepper'), NULL, NULL, NULL FROM recipes WHERE id = '3c0fb614-910e-4bbc-9fc2-cffd0ec74f9f';

INSERT OR IGNORE INTO recipes (id, title, description, icon, servings, prep_minutes, instructions, created_at, updated_at)
  SELECT 'fe7f6029-438a-4097-981b-dc84df12a780', 'Egg Bites', 'Blended eggs and cottage cheese baked in a muffin tin with bacon, cheddar and spinach. Twelve bites, and two or three is a breakfast.', '🥚', 6, 30, '[{"title": "Heat the oven", "text": "Heat the oven to 325°F and grease a 12-cup muffin tin well.", "ingredientRefs": []}, {"title": "Blend", "text": "Blend the eggs, cottage cheese, salt and pepper until smooth, about 30 seconds.", "ingredientRefs": [0, 1, 5, 6]}, {"title": "Fill", "text": "Divide the bacon, spinach and cheddar between the cups, then pour the egg over.", "ingredientRefs": [2, 3, 4]}, {"title": "Bake", "text": "Bake 22 to 25 minutes, until just set in the middle. Cool in the tin 5 minutes.", "ingredientRefs": []}, {"title": "Keep", "text": "Refrigerate up to 5 days or freeze up to 2 months.", "ingredientRefs": []}, {"title": "On the day", "text": "Microwave 30 to 45 seconds, or a minute from frozen.", "ingredientRefs": []}]', unixepoch() * 1000, unixepoch() * 1000 WHERE EXISTS (SELECT 1 FROM recipes WHERE title = 'Biscuits and Gravy' AND archived_at IS NULL);
INSERT OR IGNORE INTO recipe_tags (recipe_id, tag) SELECT id, 'breakfast' FROM recipes WHERE id = 'fe7f6029-438a-4097-981b-dc84df12a780';
INSERT OR IGNORE INTO recipe_tags (recipe_id, tag) SELECT id, 'make-ahead' FROM recipes WHERE id = 'fe7f6029-438a-4097-981b-dc84df12a780';
INSERT OR IGNORE INTO recipe_tags (recipe_id, tag) SELECT id, 'protein' FROM recipes WHERE id = 'fe7f6029-438a-4097-981b-dc84df12a780';
INSERT OR IGNORE INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note)
  SELECT id, 0, '10 eggs', (SELECT id FROM ingredients WHERE name = 'eggs'), 10, NULL, NULL FROM recipes WHERE id = 'fe7f6029-438a-4097-981b-dc84df12a780';
INSERT OR IGNORE INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note)
  SELECT id, 1, '1 cup cottage cheese', (SELECT id FROM ingredients WHERE name = 'cottage cheese'), 1, 'cup', NULL FROM recipes WHERE id = 'fe7f6029-438a-4097-981b-dc84df12a780';
INSERT OR IGNORE INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note)
  SELECT id, 2, '1 cup shredded cheddar cheese', (SELECT id FROM ingredients WHERE name = 'cheddar cheese'), 1, 'cup', 'shredded' FROM recipes WHERE id = 'fe7f6029-438a-4097-981b-dc84df12a780';
INSERT OR IGNORE INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note)
  SELECT id, 3, '6 slices bacon, cooked and crumbled', (SELECT id FROM ingredients WHERE name = 'bacon'), 6, 'slice', 'cooked and crumbled' FROM recipes WHERE id = 'fe7f6029-438a-4097-981b-dc84df12a780';
INSERT OR IGNORE INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note)
  SELECT id, 4, '1 cup spinach, chopped', (SELECT id FROM ingredients WHERE name = 'spinach'), 1, 'cup', 'chopped' FROM recipes WHERE id = 'fe7f6029-438a-4097-981b-dc84df12a780';
INSERT OR IGNORE INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note)
  SELECT id, 5, 'kosher salt', (SELECT id FROM ingredients WHERE name = 'kosher salt'), NULL, NULL, NULL FROM recipes WHERE id = 'fe7f6029-438a-4097-981b-dc84df12a780';
INSERT OR IGNORE INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note)
  SELECT id, 6, 'black pepper', (SELECT id FROM ingredients WHERE name = 'black pepper'), NULL, NULL, NULL FROM recipes WHERE id = 'fe7f6029-438a-4097-981b-dc84df12a780';

INSERT OR IGNORE INTO recipes (id, title, description, icon, servings, prep_minutes, instructions, created_at, updated_at)
  SELECT '2c2d1e7d-1307-43b9-bede-6fe552cfc618', 'Banana Baked Oatmeal Cups', 'Oats, ripe banana, egg and a few chocolate chips baked in a muffin tin. Eaten cold from the fridge.', '🍌', 6, 35, '[{"title": "Heat the oven", "text": "Heat the oven to 350°F and grease a 12-cup muffin tin.", "ingredientRefs": []}, {"title": "Mix the wet", "text": "Mash the bananas in a big bowl, then whisk in the eggs, milk and maple syrup.", "ingredientRefs": [0, 1, 2, 7]}, {"title": "Add the oats", "text": "Stir in the oats, baking powder, cinnamon and salt, then fold in the chocolate chips.", "ingredientRefs": [3, 4, 5, 6, 8]}, {"title": "Bake", "text": "Divide between the cups and bake 22 to 25 minutes, until golden and firm.", "ingredientRefs": []}, {"title": "Keep", "text": "Cool, then refrigerate up to 5 days. Eat cold, or warm 20 seconds in the microwave.", "ingredientRefs": []}]', unixepoch() * 1000, unixepoch() * 1000 WHERE EXISTS (SELECT 1 FROM recipes WHERE title = 'Biscuits and Gravy' AND archived_at IS NULL);
INSERT OR IGNORE INTO recipe_tags (recipe_id, tag) SELECT id, 'breakfast' FROM recipes WHERE id = '2c2d1e7d-1307-43b9-bede-6fe552cfc618';
INSERT OR IGNORE INTO recipe_tags (recipe_id, tag) SELECT id, 'make-ahead' FROM recipes WHERE id = '2c2d1e7d-1307-43b9-bede-6fe552cfc618';
INSERT OR IGNORE INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note)
  SELECT id, 0, '3 very ripe bananas', (SELECT id FROM ingredients WHERE name = 'bananas'), 3, NULL, 'very ripe' FROM recipes WHERE id = '2c2d1e7d-1307-43b9-bede-6fe552cfc618';
INSERT OR IGNORE INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note)
  SELECT id, 1, '2 eggs', (SELECT id FROM ingredients WHERE name = 'eggs'), 2, NULL, NULL FROM recipes WHERE id = '2c2d1e7d-1307-43b9-bede-6fe552cfc618';
INSERT OR IGNORE INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note)
  SELECT id, 2, '1 cup milk', (SELECT id FROM ingredients WHERE name = 'milk'), 1, 'cup', NULL FROM recipes WHERE id = '2c2d1e7d-1307-43b9-bede-6fe552cfc618';
INSERT OR IGNORE INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note)
  SELECT id, 3, '3 cups old fashioned oats', (SELECT id FROM ingredients WHERE name = 'old fashioned oats'), 3, 'cup', NULL FROM recipes WHERE id = '2c2d1e7d-1307-43b9-bede-6fe552cfc618';
INSERT OR IGNORE INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note)
  SELECT id, 4, '1 tsp baking powder', (SELECT id FROM ingredients WHERE name = 'baking powder'), 1, 'tsp', NULL FROM recipes WHERE id = '2c2d1e7d-1307-43b9-bede-6fe552cfc618';
INSERT OR IGNORE INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note)
  SELECT id, 5, '1 tsp cinnamon', (SELECT id FROM ingredients WHERE name = 'cinnamon'), 1, 'tsp', NULL FROM recipes WHERE id = '2c2d1e7d-1307-43b9-bede-6fe552cfc618';
INSERT OR IGNORE INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note)
  SELECT id, 6, '1/4 tsp kosher salt', (SELECT id FROM ingredients WHERE name = 'kosher salt'), 0.25, 'tsp', NULL FROM recipes WHERE id = '2c2d1e7d-1307-43b9-bede-6fe552cfc618';
INSERT OR IGNORE INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note)
  SELECT id, 7, '2 tbsp maple syrup', (SELECT id FROM ingredients WHERE name = 'maple syrup'), 2, 'tbsp', NULL FROM recipes WHERE id = '2c2d1e7d-1307-43b9-bede-6fe552cfc618';
INSERT OR IGNORE INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note)
  SELECT id, 8, '1/3 cup chocolate chips', (SELECT id FROM ingredients WHERE name = 'chocolate chips'), 0.333, 'cup', NULL FROM recipes WHERE id = '2c2d1e7d-1307-43b9-bede-6fe552cfc618';

INSERT OR IGNORE INTO recipes (id, title, description, icon, servings, prep_minutes, instructions, created_at, updated_at)
  SELECT '177b5d75-9edf-4b60-a379-4b000b76c5f1', 'Breakfast Quesadilla', 'Scrambled egg, cheese and salsa in a crisped tortilla.', '🫓', 2, 8, '[{"title": "Scramble", "text": "Melt the butter in a skillet over medium heat. Scramble the eggs with salt and pepper until just set, about 2 minutes, and take them out.", "ingredientRefs": [0, 4, 5, 6]}, {"title": "Fill and fold", "text": "Lay a tortilla in the pan. Cover half with half the cheese and half the eggs, and fold it over. Repeat with the second.", "ingredientRefs": [1, 2]}, {"title": "Crisp", "text": "Cook 2 minutes a side until golden and the cheese melts. Cut in half and serve with the salsa.", "ingredientRefs": [3]}]', unixepoch() * 1000, unixepoch() * 1000 WHERE EXISTS (SELECT 1 FROM recipes WHERE title = 'Biscuits and Gravy' AND archived_at IS NULL);
INSERT OR IGNORE INTO recipe_tags (recipe_id, tag) SELECT id, 'breakfast' FROM recipes WHERE id = '177b5d75-9edf-4b60-a379-4b000b76c5f1';
INSERT OR IGNORE INTO recipe_tags (recipe_id, tag) SELECT id, 'fast' FROM recipes WHERE id = '177b5d75-9edf-4b60-a379-4b000b76c5f1';
INSERT OR IGNORE INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note)
  SELECT id, 0, '4 eggs', (SELECT id FROM ingredients WHERE name = 'eggs'), 4, NULL, NULL FROM recipes WHERE id = '177b5d75-9edf-4b60-a379-4b000b76c5f1';
INSERT OR IGNORE INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note)
  SELECT id, 1, '2 flour tortillas', (SELECT id FROM ingredients WHERE name = 'flour tortillas'), 2, NULL, NULL FROM recipes WHERE id = '177b5d75-9edf-4b60-a379-4b000b76c5f1';
INSERT OR IGNORE INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note)
  SELECT id, 2, '1/2 cup shredded mexican cheese', (SELECT id FROM ingredients WHERE name = 'shredded mexican cheese'), 0.5, 'cup', NULL FROM recipes WHERE id = '177b5d75-9edf-4b60-a379-4b000b76c5f1';
INSERT OR IGNORE INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note)
  SELECT id, 3, '1/4 cup salsa', (SELECT id FROM ingredients WHERE name = 'salsa'), 0.25, 'cup', NULL FROM recipes WHERE id = '177b5d75-9edf-4b60-a379-4b000b76c5f1';
INSERT OR IGNORE INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note)
  SELECT id, 4, '1 tsp butter', (SELECT id FROM ingredients WHERE name = 'butter'), 1, 'tsp', NULL FROM recipes WHERE id = '177b5d75-9edf-4b60-a379-4b000b76c5f1';
INSERT OR IGNORE INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note)
  SELECT id, 5, 'kosher salt', (SELECT id FROM ingredients WHERE name = 'kosher salt'), NULL, NULL, NULL FROM recipes WHERE id = '177b5d75-9edf-4b60-a379-4b000b76c5f1';
INSERT OR IGNORE INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note)
  SELECT id, 6, 'black pepper', (SELECT id FROM ingredients WHERE name = 'black pepper'), NULL, NULL, NULL FROM recipes WHERE id = '177b5d75-9edf-4b60-a379-4b000b76c5f1';

INSERT OR IGNORE INTO recipes (id, title, description, icon, servings, prep_minutes, instructions, created_at, updated_at)
  SELECT '7e89db58-ca39-4c26-bf3c-9604ff7506e1', 'Everything Bagel Egg and Cheese', 'A fried egg and melted cheese on a toasted bagel.', '🥯', 2, 8, '[{"title": "Toast", "text": "Split and toast the bagels.", "ingredientRefs": [0]}, {"title": "Fry the eggs", "text": "Fry the eggs in the butter over medium heat, 2 to 3 minutes. Break the yolks, flip, lay the cheese on top, and cover for 30 seconds to melt.", "ingredientRefs": [1, 2, 3]}, {"title": "Build", "text": "Sprinkle with the seasoning and sandwich each egg in a bagel.", "ingredientRefs": [4]}]', unixepoch() * 1000, unixepoch() * 1000 WHERE EXISTS (SELECT 1 FROM recipes WHERE title = 'Biscuits and Gravy' AND archived_at IS NULL);
INSERT OR IGNORE INTO recipe_tags (recipe_id, tag) SELECT id, 'breakfast' FROM recipes WHERE id = '7e89db58-ca39-4c26-bf3c-9604ff7506e1';
INSERT OR IGNORE INTO recipe_tags (recipe_id, tag) SELECT id, 'fast' FROM recipes WHERE id = '7e89db58-ca39-4c26-bf3c-9604ff7506e1';
INSERT OR IGNORE INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note)
  SELECT id, 0, '2 bagels', (SELECT id FROM ingredients WHERE name = 'bagels'), 2, NULL, NULL FROM recipes WHERE id = '7e89db58-ca39-4c26-bf3c-9604ff7506e1';
INSERT OR IGNORE INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note)
  SELECT id, 1, '2 eggs', (SELECT id FROM ingredients WHERE name = 'eggs'), 2, NULL, NULL FROM recipes WHERE id = '7e89db58-ca39-4c26-bf3c-9604ff7506e1';
INSERT OR IGNORE INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note)
  SELECT id, 2, '2 slices cheddar cheese', (SELECT id FROM ingredients WHERE name = 'cheddar cheese slices'), 2, 'slice', NULL FROM recipes WHERE id = '7e89db58-ca39-4c26-bf3c-9604ff7506e1';
INSERT OR IGNORE INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note)
  SELECT id, 3, '1 tsp butter', (SELECT id FROM ingredients WHERE name = 'butter'), 1, 'tsp', NULL FROM recipes WHERE id = '7e89db58-ca39-4c26-bf3c-9604ff7506e1';
INSERT OR IGNORE INTO recipe_ingredients (recipe_id, position, raw_text, ingredient_id, quantity, unit, note)
  SELECT id, 4, '1/2 tsp everything bagel seasoning', (SELECT id FROM ingredients WHERE name = 'everything bagel seasoning'), 0.5, 'tsp', NULL FROM recipes WHERE id = '7e89db58-ca39-4c26-bf3c-9604ff7506e1';

UPDATE recipes SET prep_minutes = 3, updated_at = unixepoch() * 1000 WHERE title = 'Oatmeal' AND archived_at IS NULL AND prep_minutes IS NULL AND cook_minutes IS NULL;
UPDATE recipes SET prep_minutes = 10, updated_at = unixepoch() * 1000 WHERE title = 'Avocado Toast with Egg' AND archived_at IS NULL AND prep_minutes IS NULL AND cook_minutes IS NULL;
UPDATE recipes SET prep_minutes = 25, updated_at = unixepoch() * 1000 WHERE title = 'Copycat Chick-fil-A Bowl' AND archived_at IS NULL AND prep_minutes IS NULL AND cook_minutes IS NULL;
UPDATE recipes SET prep_minutes = 20, updated_at = unixepoch() * 1000 WHERE title = 'Bacon and Eggs' AND archived_at IS NULL AND prep_minutes IS NULL AND cook_minutes IS NULL;
UPDATE recipes SET prep_minutes = 3, updated_at = unixepoch() * 1000 WHERE title = 'Bagel and Cream Cheese' AND archived_at IS NULL AND prep_minutes IS NULL AND cook_minutes IS NULL;
UPDATE recipes SET prep_minutes = 2, updated_at = unixepoch() * 1000 WHERE title = 'Cereal' AND archived_at IS NULL AND prep_minutes IS NULL AND cook_minutes IS NULL;
UPDATE recipes SET prep_minutes = 5, updated_at = unixepoch() * 1000 WHERE title = 'Smoothie' AND archived_at IS NULL AND prep_minutes IS NULL AND cook_minutes IS NULL;
UPDATE recipes SET prep_minutes = 40, updated_at = unixepoch() * 1000 WHERE title = 'Breakfast Burritos' AND archived_at IS NULL AND prep_minutes IS NULL AND cook_minutes IS NULL;
UPDATE recipes SET prep_minutes = 3, updated_at = unixepoch() * 1000 WHERE title = 'Yogurt with Granola and Honey' AND archived_at IS NULL AND prep_minutes IS NULL AND cook_minutes IS NULL;
UPDATE recipes SET prep_minutes = 10, updated_at = unixepoch() * 1000 WHERE title = 'Eggs + Toast' AND archived_at IS NULL AND prep_minutes IS NULL AND cook_minutes IS NULL;
UPDATE recipes SET prep_minutes = 30, updated_at = unixepoch() * 1000 WHERE title = 'Biscuits and Gravy' AND archived_at IS NULL AND prep_minutes IS NULL AND cook_minutes IS NULL;
UPDATE recipes SET prep_minutes = 5, updated_at = unixepoch() * 1000 WHERE title = 'Peanut Butter and Banana Toast' AND archived_at IS NULL AND prep_minutes IS NULL AND cook_minutes IS NULL;
UPDATE recipes SET prep_minutes = 1, updated_at = unixepoch() * 1000 WHERE title = 'Overnight Oats' AND archived_at IS NULL AND prep_minutes IS NULL AND cook_minutes IS NULL;
UPDATE recipes SET prep_minutes = 35, updated_at = unixepoch() * 1000 WHERE title = 'Homemade Muffins' AND archived_at IS NULL AND prep_minutes IS NULL AND cook_minutes IS NULL;
UPDATE recipes SET prep_minutes = 5, updated_at = unixepoch() * 1000 WHERE title = 'Waffles' AND archived_at IS NULL AND prep_minutes IS NULL AND cook_minutes IS NULL;
UPDATE recipes SET prep_minutes = 35, updated_at = unixepoch() * 1000 WHERE title = 'Sheet Pan Pancakes' AND archived_at IS NULL AND prep_minutes IS NULL AND cook_minutes IS NULL;
UPDATE recipes SET prep_minutes = 20, updated_at = unixepoch() * 1000 WHERE title = 'Omelets' AND archived_at IS NULL AND prep_minutes IS NULL AND cook_minutes IS NULL;
UPDATE recipes SET prep_minutes = 20, updated_at = unixepoch() * 1000 WHERE title = 'Bacon and Egg Breakfast Sandwiches' AND archived_at IS NULL AND prep_minutes IS NULL AND cook_minutes IS NULL;
UPDATE recipes SET prep_minutes = 30, updated_at = unixepoch() * 1000 WHERE title = 'Brinner W/ French Toast' AND archived_at IS NULL AND prep_minutes IS NULL AND cook_minutes IS NULL;
UPDATE recipes SET prep_minutes = 25, updated_at = unixepoch() * 1000 WHERE title = 'Steak and Eggs' AND archived_at IS NULL AND prep_minutes IS NULL AND cook_minutes IS NULL;
UPDATE recipes SET prep_minutes = 3, updated_at = unixepoch() * 1000 WHERE title = 'Jimmy Dean Breakfast' AND archived_at IS NULL AND prep_minutes IS NULL AND cook_minutes IS NULL;

INSERT OR IGNORE INTO recipe_tags (recipe_id, tag) SELECT id, 'make-ahead' FROM recipes WHERE title = 'Homemade Muffins' AND archived_at IS NULL;

WITH wanted(list, pos, title) AS (VALUES
  ('weekday', 0, 'Freezer Breakfast Burritos'),
  ('weekday', 1, 'Sausage, Egg and Cheese English Muffins'),
  ('weekday', 2, 'Egg Bites'),
  ('weekday', 3, 'Banana Baked Oatmeal Cups'),
  ('weekday', 4, 'Breakfast Quesadilla'),
  ('weekday', 5, 'Everything Bagel Egg and Cheese'),
  ('weekday', 6, 'Overnight Oats'),
  ('weekday', 7, 'Yogurt with Granola and Honey'),
  ('weekday', 8, 'Peanut Butter and Banana Toast'),
  ('weekday', 9, 'Avocado Toast with Egg'),
  ('weekday', 10, 'Homemade Muffins'),
  ('weekday', 11, 'Bagel and Cream Cheese'),
  ('weekday', 12, 'Waffles'),
  ('weekday', 13, 'Smoothie'),
  ('weekday', 14, 'Eggs + Toast'),
  ('weekday', 15, 'Oatmeal'),
  ('weekend', 0, 'Biscuits and Gravy'),
  ('weekend', 1, 'Copycat Chick-fil-A Bowl'),
  ('weekend', 2, 'Sheet Pan Pancakes'),
  ('weekend', 3, 'Brinner W/ French Toast'),
  ('weekend', 4, 'Steak and Eggs'),
  ('weekend', 5, 'Omelets'),
  ('weekend', 6, 'Bacon and Egg Breakfast Sandwiches'),
  ('weekend', 7, 'Breakfast Burritos'),
  ('weekend', 8, 'Bacon and Eggs')
),
picked AS (SELECT w.list, w.pos, r.id FROM wanted w JOIN recipes r ON r.title = w.title AND r.archived_at IS NULL)
INSERT OR IGNORE INTO household_settings (key, value, updated_at)
SELECT 'breakfast_lists', json_object(
    'weekday', (SELECT json_group_array(id) FROM (SELECT id FROM picked WHERE list = 'weekday' ORDER BY pos)),
    'weekend', (SELECT json_group_array(id) FROM (SELECT id FROM picked WHERE list = 'weekend' ORDER BY pos)),
    'outDays', json('[]')),
  unixepoch() * 1000
WHERE EXISTS (SELECT 1 FROM recipes WHERE title = 'Biscuits and Gravy' AND archived_at IS NULL);

DELETE FROM household_settings WHERE key IN ('breakfast_rotation', 'breakfast_cursor');
