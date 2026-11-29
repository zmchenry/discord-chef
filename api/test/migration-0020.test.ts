import { afterEach, expect, it } from 'vitest'

import { applyMigration, createTestDb, type TestDb } from './setup/testDb'

let testDb: TestDb
afterEach(async () => {
  await testDb.dispose()
})

async function seed(db: D1Database) {
  await db.prepare(`INSERT INTO users (id, display_name, created_at) VALUES ('u1', 'U', 1)`).run()
  await db.prepare(`INSERT INTO weeks (id, created_at, updated_at) VALUES ('2026-11-22', 1, 1)`).run()
  await db.prepare(`INSERT INTO recipes (id, title, created_at, updated_at) VALUES ('r1', 'Chili', 1, 1)`).run()
}

it('rebuilds plan_slots without losing rows or servings', async () => {
  testDb = await createTestDb({ through: '0019' })
  const { db } = testDb
  await seed(db)
  await db
    .prepare(
      `INSERT INTO plan_slots (id, week_id, day, meal, kind, recipe_id, servings, source, locked, updated_by, updated_at)
       VALUES (1, '2026-11-22', 0, 'dinner', 'recipe', 'r1', 3, 'auto', 1, 'u1', 5),
              (2, '2026-11-22', 1, 'dinner', 'eat_out', NULL, NULL, 'manual', 0, NULL, 6)`,
    )
    .run()
  await db
    .prepare(
      `INSERT INTO plan_slot_portions (slot_id, slot_key, portions, total, updated_by, updated_at)
       VALUES (1, 'k', '{"u1": 2.5}', 2.5, 'u1', 7)`,
    )
    .run()
  const before = (await db.prepare('SELECT * FROM plan_slots ORDER BY id').all()).results

  await applyMigration(db, '0020')

  const after = (await db.prepare('SELECT * FROM plan_slots ORDER BY id').all()).results
  expect(after).toEqual(before.map((row) => ({ ...row, free_text: null, link_url: null })))

  const portions = await db.prepare('SELECT slot_id, total FROM plan_slot_portions').all()
  expect(portions.results).toEqual([{ slot_id: 1, total: 2.5 }])

  const names = (await db.prepare('SELECT name FROM sqlite_master').all()).results.map((r) => r.name)
  expect(names).toContain('plan_slots_recipe')
  expect(names).not.toContain('plan_slots_new')
  expect(names).not.toContain('plan_slot_portions_keep')
})

it('enforces the custom checks', async () => {
  testDb = await createTestDb()
  const { db } = testDb
  await seed(db)
  const insert = (day: number, kind: string, recipeId: string | null, freeText: string | null) =>
    db
      .prepare(
        `INSERT INTO plan_slots (week_id, day, meal, kind, recipe_id, free_text, updated_at)
         VALUES ('2026-11-22', ?, 'dinner', ?, ?, ?, 1)`,
      )
      .bind(day, kind, recipeId, freeText)
      .run()

  await expect(insert(0, 'custom', null, 'tacos')).resolves.toBeDefined()
  await expect(insert(1, 'custom', null, null)).rejects.toThrow()
  await expect(insert(2, 'recipe', 'r1', 'tacos')).rejects.toThrow()
  await expect(insert(3, 'custom', null, '  ')).rejects.toThrow()
})
