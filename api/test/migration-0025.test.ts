import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { afterEach, expect, it } from 'vitest'

import { recipesNeedingAmounts } from '../src/nutrition/amounts'
import { parseSteps } from '../../shared/recipeStructure'
import { applyMigration, applySqlFile, createTestDb, type TestDb } from './setup/testDb'

const here = path.dirname(fileURLToPath(import.meta.url))
const FIXTURE = path.join(here, 'fixtures/linked-recipes-2026-12-01.sql')
const REVERT = path.join(here, '../../scripts/revert-0025.sql')

const BEEF_BOWL = 'eef5669f-6dbd-4fb1-94ec-152f432cc6a8'
const BUTTER_CHICKEN = 'b3804a45-a3c5-4967-8425-d09a67018df4'
const MUFFINS = 'c8055750-a5d3-46d3-a171-85ee18f9c25c'
const KALE_PESTO = '484d04dc-edba-4d00-84a2-d3b2ee0a5f68'
const CHOPPED_CHEESE = 'c5d4a40a-79a5-4b6c-8fa6-7e631a5bf776'
const BLT = '0032a303-2b1b-4637-aa21-8f2f11dc6697'
const NEW_INGREDIENTS = [
  'ground cumin',
  'cayenne pepper',
  'plain non-fat yogurt',
  'pickled jalapeños',
  'chicken thighs',
  'lemon juice',
  'garam masala',
  'ginger',
  'tomato passata',
  'heavy cream',
  'basmati rice',
  'walnuts',
  'cherry tomatoes',
  'fresh mozzarella',
  'fine sea salt',
]

let testDb: TestDb
afterEach(async () => {
  await testDb.dispose()
})

async function productionCopy(): Promise<D1Database> {
  testDb = await createTestDb({ through: '0024' })
  await applySqlFile(testDb.db, FIXTURE)
  return testDb.db
}

const recipe = (db: D1Database, id: string) =>
  db
    .prepare('SELECT servings, instructions, notes, updated_at FROM recipes WHERE id = ?1')
    .bind(id)
    .first<{ servings: number | null; instructions: string; notes: string | null; updated_at: number }>()

const lines = async (db: D1Database, id: string) =>
  (
    await db
      .prepare(
        `SELECT ri.position, ri.raw_text, i.name, ri.quantity, ri.unit, ri.note, ri.optional, ri.group_label
         FROM recipe_ingredients ri LEFT JOIN ingredients i ON i.id = ri.ingredient_id
         WHERE ri.recipe_id = ?1 ORDER BY ri.position`,
      )
      .bind(id)
      .all<{ position: number; raw_text: string; name: string; quantity: number | null; unit: string | null; group_label: string | null }>()
  ).results

const estimatedPositions = async (db: D1Database, id: string) => {
  const row = await db.prepare('SELECT lines FROM recipe_amount_estimates WHERE recipe_id = ?1').bind(id).first<{ lines: string }>()
  return (JSON.parse(row!.lines) as { position: number }[]).map((l) => l.position)
}

async function snapshot(db: D1Database, withUpdatedAt = true) {
  const tables = ['ingredients', 'recipe_ingredients', 'recipe_amount_estimates']
  const out: Record<string, unknown[]> = {}
  for (const t of tables) out[t] = (await db.prepare(`SELECT * FROM ${t} ORDER BY rowid`).all()).results
  const recipes = (await db.prepare('SELECT * FROM recipes ORDER BY id').all<Record<string, unknown>>()).results
  out.recipes = withUpdatedAt ? recipes : recipes.map(({ updated_at: _, ...r }) => r)
  return out
}

it('fills the four recipes from their pages', async () => {
  const db = await productionCopy()
  await applyMigration(db, '0025')

  const servings = await Promise.all([BEEF_BOWL, BUTTER_CHICKEN, MUFFINS, KALE_PESTO].map(async (id) => (await recipe(db, id))!.servings))
  expect(servings).toEqual([3, 3, 8, 4])
  expect((await recipe(db, CHOPPED_CHEESE))!.servings).toBe(1)
  expect((await recipe(db, BLT))!.servings).toBe(1)

  for (const id of [BEEF_BOWL, BUTTER_CHICKEN, MUFFINS, KALE_PESTO]) {
    const r = (await recipe(db, id))!
    const count = (await lines(db, id)).length
    const steps = parseSteps(JSON.parse(r.instructions))
    expect(steps.length).toBeGreaterThan(2)
    expect(steps.flatMap((s) => s.ingredientRefs).every((n) => n < count)).toBe(true)
    expect(r.notes).toMatch(/^Re-import from link to fill in steps\.\n\nSteps, servings and ingredients from [a-z.]+, imported 2026-12\.$/)
  }

  const butter = await lines(db, BUTTER_CHICKEN)
  expect(butter[8]).toMatchObject({ raw_text: '1 1/2 lb chicken thigh fillets, cut into bite-size pieces', name: 'chicken thighs', quantity: 1.5, unit: 'lb', group_label: 'Marinade' })
  expect([...new Set(butter.map((l) => l.group_label))]).toEqual(['Marinade', 'Curry', 'To serve'])
  expect(butter[14]).toMatchObject({ raw_text: 'Basmati rice or white rice', name: 'basmati rice', quantity: null })
  expect(butter[16]).toMatchObject({ raw_text: 'Naan', quantity: 4 })

  const beef = await lines(db, BEEF_BOWL)
  expect(beef).toHaveLength(14)
  expect(beef[6]).toMatchObject({ raw_text: '50 g yogurt, non-fat, plain', name: 'plain non-fat yogurt' })
  expect(beef[13]).toMatchObject({ raw_text: 'Romaine lettuce, chopped', name: 'romaine lettuce', quantity: null, unit: null, group_label: 'Bowl components' })

  expect(await estimatedPositions(db, BEEF_BOWL)).toEqual([])
  expect(await estimatedPositions(db, BUTTER_CHICKEN)).toEqual([16])
  expect(await estimatedPositions(db, KALE_PESTO)).toEqual([])
  expect(await estimatedPositions(db, MUFFINS)).toEqual([])

  const due = await recipesNeedingAmounts(db, 10)
  expect(due.filter((id) => [BEEF_BOWL, BUTTER_CHICKEN, MUFFINS, KALE_PESTO].includes(id))).toEqual([])

  const scratch = await db.prepare(`SELECT name FROM sqlite_master WHERE name = '_m0025'`).first()
  expect(scratch).toBeNull()
})

it('changes nothing the second time', async () => {
  const db = await productionCopy()
  await applyMigration(db, '0025')
  const once = await snapshot(db)
  await applyMigration(db, '0025')
  expect(await snapshot(db)).toEqual(once)
})

it('leaves a recipe a person has edited alone', async () => {
  const db = await productionCopy()
  await db.prepare(`UPDATE recipe_ingredients SET raw_text = 'Romaine' WHERE recipe_id = ?1 AND position = 4`).bind(BEEF_BOWL).run()
  await db.prepare('UPDATE recipes SET servings = 2 WHERE id IN (?1, ?2)').bind(KALE_PESTO, CHOPPED_CHEESE).run()
  const before = { beef: await lines(db, BEEF_BOWL), kale: await lines(db, KALE_PESTO) }

  await applyMigration(db, '0025')

  expect(await lines(db, BEEF_BOWL)).toEqual(before.beef)
  expect(await lines(db, KALE_PESTO)).toEqual(before.kale)
  expect((await recipe(db, BEEF_BOWL))!.instructions).toBe('[]')
  expect((await recipe(db, KALE_PESTO))!.servings).toBe(2)
  expect((await recipe(db, CHOPPED_CHEESE))!.servings).toBe(2)
  expect((await recipe(db, BLT))!.servings).toBe(1)
  expect((await recipe(db, BUTTER_CHICKEN))!.servings).toBe(3)
  const created = await db.prepare(`SELECT name FROM ingredients WHERE name IN ('walnuts', 'cayenne pepper', 'ground cumin') ORDER BY name`).all()
  expect(created.results).toEqual([{ name: 'ground cumin' }])
})

it('does nothing to a fresh database', async () => {
  testDb = await createTestDb()
  const { results } = await testDb.db
    .prepare(`SELECT count(*) AS n FROM ingredients WHERE name IN (${NEW_INGREDIENTS.map(() => '?').join(', ')})`)
    .bind(...NEW_INGREDIENTS)
    .all<{ n: number }>()
  expect(results[0]!.n).toBe(0)
})

it('reverts to the export, apart from updated_at', async () => {
  const db = await productionCopy()
  const before = await snapshot(db, false)
  await applyMigration(db, '0025')
  await applySqlFile(db, REVERT)
  expect(await snapshot(db, false)).toEqual(before)
})

it("doesn't revert a recipe a person changed after the import", async () => {
  const db = await productionCopy()
  await applyMigration(db, '0025')
  await db.prepare(`UPDATE recipes SET instructions = '["My own step"]' WHERE id = ?1`).bind(BEEF_BOWL).run()
  const beef = await lines(db, BEEF_BOWL)

  await applySqlFile(db, REVERT)

  expect(await lines(db, BEEF_BOWL)).toEqual(beef)
  expect((await recipe(db, BEEF_BOWL))!.servings).toBe(3)
  expect((await recipe(db, BUTTER_CHICKEN))!.instructions).toBe('[]')
  const kept = await db.prepare(`SELECT name FROM ingredients WHERE name IN ('cayenne pepper', 'heavy cream') ORDER BY name`).all()
  expect(kept.results).toEqual([{ name: 'cayenne pepper' }])
})
