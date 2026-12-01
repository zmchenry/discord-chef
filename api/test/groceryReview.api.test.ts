import { afterEach, beforeEach, expect, it } from 'vitest'

import { reviewProgress, type GroceryReview } from '../../shared/groceryReview'
import type { Recipe, RecipeInput } from '../../shared/schema'
import type { ShoppingWeekResponse } from '../../shared/shopping'
import { call, devEnv, devRequest } from './helpers'
import { createTestDb, type TestDb } from './setup/testDb'

let testDb: TestDb
let env: Env

beforeEach(async () => {
  testDb = await createTestDb()
  env = devEnv(testDb.db)
})

afterEach(async () => {
  await testDb.dispose()
})

const WEEK = '2026-12-06'

async function json<T>(req: Request, status = 200): Promise<T> {
  const res = await call(env, req)
  expect(res.status, await res.clone().text()).toBe(status)
  return (await res.json()) as T
}

const recipe = (input: RecipeInput) => json<Recipe>(devRequest('POST', '/api/recipes', { servings: 2, ...input }), 201)

async function plan(day: number, recipeId: string, meal = 'dinner') {
  const now = Date.now()
  await testDb.db.batch([
    testDb.db.prepare('INSERT OR IGNORE INTO weeks (id, created_at, updated_at) VALUES (?1, ?2, ?2)').bind(WEEK, now),
    testDb.db
      .prepare(`INSERT INTO plan_slots (week_id, day, meal, kind, recipe_id, updated_at) VALUES (?1, ?2, ?3, 'recipe', ?4, ?5)`)
      .bind(WEEK, day, meal, recipeId, now),
  ])
}

const review = () => json<GroceryReview>(devRequest('GET', `/api/weeks/${WEEK}/groceries`))
const choose = (choices: Array<{ key: string; choice: string; swapName?: string }>) =>
  json<GroceryReview>(devRequest('PUT', `/api/weeks/${WEEK}/groceries/choices`, { choices }))
const list = () => json<ShoppingWeekResponse>(devRequest('GET', `/api/weeks/${WEEK}/shopping`))
const generate = () => json<ShoppingWeekResponse>(devRequest('POST', `/api/weeks/${WEEK}/shopping/generate`, {}))
const items = (w: ShoppingWeekResponse) => Object.fromEntries(w.lists.flatMap((l) => l.items.map((i) => [i.name, i])))
const keyOf = (r: GroceryReview, name: string) => r.recipes.flatMap((x) => x.rows).find((x) => x.name === name)!.key

async function twoDinners() {
  const bake = await recipe({
    title: 'Chicken and Zucchini Bake',
    ingredients: [
      { rawText: '3 cups rotisserie chicken' },
      { rawText: '3 zucchini' },
      { rawText: '1/2 cup sour cream' },
      { rawText: '1/2 cup butter' },
      { rawText: 'kosher salt' },
    ],
  })
  const thai = await recipe({
    title: 'Thai Peanut Coconut Chicken',
    ingredients: [
      { rawText: '1/4 cup cilantro' },
      { rawText: '1/3 cup peanut butter' },
      { rawText: '2 zucchini' },
      { rawText: '1 cup greek yogurt' },
    ],
  })
  await plan(0, bake.id)
  await plan(4, thai.id)
  return { bake, thai }
}

it('lists the week recipe by recipe, dinners first, with basics that need no answer', async () => {
  const { bake, thai } = await twoDinners()
  const cereal = await recipe({ title: 'Cereal', ingredients: [{ rawText: '1 cup milk' }] })
  await plan(1, cereal.id, 'breakfast')
  await plan(2, cereal.id, 'breakfast')
  const typed = Date.now()
  await testDb.db
    .prepare(`INSERT INTO plan_slots (week_id, day, meal, kind, free_text, updated_at) VALUES (?1, 2, 'dinner', 'custom', 'Pizza night', ?2)`)
    .bind(WEEK, typed)
    .run()

  const r = await review()
  expect(r.recipes.map((x) => x.title)).toEqual(['Chicken and Zucchini Bake', 'Thai Peanut Coconut Chicken', 'Cereal'])
  expect(r.recipes[2]!.rows[0]).toMatchObject({ name: 'milk', amount: '2 cups' })
  expect(r.nothingToReview).toEqual([{ title: 'Pizza night', date: '2026-12-08', meal: 'dinner' }])
  const salt = r.recipes[0]!.rows.find((x) => x.name === 'kosher salt')!
  expect(salt).toMatchObject({ basic: true, choice: null })
  expect(reviewProgress(r)).toMatchObject({ done: 0, total: 3, undecided: 9, finished: false })
  expect(r.recipes.find((x) => x.recipeId === thai.id)!.rows.find((x) => x.name === 'zucchini')!.key).toBe(
    r.recipes.find((x) => x.recipeId === bake.id)!.rows.find((x) => x.name === 'zucchini')!.key,
  )
})

it('applies get, have, skip and swap to the built list, and decides a shared ingredient once', async () => {
  await twoDinners()
  let r = await review()
  const key = (name: string) => keyOf(r, name)
  await generate()
  r = await choose([
    { key: key('rotisserie chicken'), choice: 'get' },
    { key: key('zucchini'), choice: 'have' },
    { key: key('sour cream'), choice: 'swap', swapName: 'Greek yogurt' },
    { key: key('butter'), choice: 'get' },
    { key: key('cilantro'), choice: 'skip' },
  ])

  for (const recipe of r.recipes) {
    expect(recipe.rows.find((x) => x.name === 'zucchini')!.choice).toBe('have')
  }
  expect(r.recipes[0]!.rows.find((x) => x.name === 'sour cream')).toMatchObject({ choice: 'swap', swapName: 'greek yogurt' })

  const w = await list()
  const byName = items(w)
  expect(byName['rotisserie chicken']).toMatchObject({ onHand: false, amount: '3 cups' })
  expect(byName.zucchini).toMatchObject({ onHand: true, haveThisWeek: true, amount: '5' })
  expect(byName.cilantro).toBeUndefined()
  expect(w.skipped).toEqual(['cilantro'])
  expect(byName['sour cream']).toBeUndefined()
  expect(byName['greek yogurt']).toMatchObject({ amount: '1½ cups', replaces: ['sour cream'] })
  expect(byName['greek yogurt']!.recipeIds.map((id) => w.recipes[id])).toEqual([
    'Chicken and Zucchini Bake',
    'Thai Peanut Coconut Chicken',
  ])
  expect(byName['kosher salt']).toMatchObject({ onHand: true, haveThisWeek: false })

  await choose([{ key: key('cilantro'), choice: 'get' }])
  expect(items(await list()).cilantro).toBeDefined()
})

it('files a swap by the catalog: its own aisle when known, Other when not', async () => {
  await twoDinners()
  await testDb.db.batch([
    testDb.db.prepare(`UPDATE ingredients SET section = 'Frozen' WHERE name = 'zucchini'`),
    testDb.db.prepare(`UPDATE ingredients SET section = 'Dairy & Eggs' WHERE name = 'sour cream'`),
    testDb.db.prepare(`INSERT INTO ingredients (name, section, aliases, created_at) VALUES ('broccoli', 'Produce', '["fresh broccoli"]', 1)`),
  ])
  const r = await review()
  await generate()
  await choose([
    { key: keyOf(r, 'zucchini'), choice: 'swap', swapName: 'Fresh broccoli' },
    { key: keyOf(r, 'sour cream'), choice: 'swap', swapName: 'creme fraiche' },
  ])
  let byName = items(await list())
  expect(byName.broccoli).toMatchObject({ section: 'Produce', replaces: ['zucchini'] })
  expect(byName.broccoli!.ingredientId).not.toBeNull()
  expect(byName['creme fraiche']).toMatchObject({ section: null, ingredientId: null, replaces: ['sour cream'] })

  await testDb.db.prepare(`INSERT INTO ingredients (name, section, created_at) VALUES ('creme fraiche', 'Dairy & Eggs', 1)`).run()
  byName = items(await generate())
  expect(byName['creme fraiche']).toMatchObject({ section: 'Dairy & Eggs' })
})

it('says once which dinner came off and what left the list with it', async () => {
  const { thai } = await twoDinners()
  await generate()
  await testDb.db.prepare('DELETE FROM plan_slots WHERE recipe_id = ?1').bind(thai.id).run()

  let r = await review()
  expect(r.cameOff!.dinners).toEqual([{ title: 'Thai Peanut Coconut Chicken', date: '2026-12-10' }])
  expect([...r.cameOff!.left].sort()).toEqual(['cilantro', 'greek yogurt', 'peanut butter'])
  expect(items(await list()).zucchini).toBeDefined()

  r = await json<GroceryReview>(devRequest('DELETE', `/api/weeks/${WEEK}/groceries/came-off`))
  expect(r.cameOff).toBeNull()
  expect((await review()).cameOff).toBeNull()
})

it("drops a came-off dinner from the line when it's planned again", async () => {
  const { thai } = await twoDinners()
  await generate()
  await testDb.db.prepare('DELETE FROM plan_slots WHERE recipe_id = ?1').bind(thai.id).run()
  expect((await review()).cameOff).not.toBeNull()
  await plan(5, thai.id)
  expect((await review()).cameOff).toBeNull()
})

it('records nothing for the first build or a list built before this change', async () => {
  const { thai } = await twoDinners()
  await generate()
  await testDb.db.prepare('UPDATE shopping_lists SET built_from = NULL').run()
  await testDb.db.prepare('DELETE FROM plan_slots WHERE recipe_id = ?1').bind(thai.id).run()
  expect((await review()).cameOff).toBeNull()
})

it('lets Get override a pantry that says it is in the house, and Have never writes the pantry', async () => {
  await twoDinners()
  const peanut = await testDb.db.prepare(`SELECT id FROM ingredients WHERE name = 'peanut butter'`).first<number>('id')
  await json(devRequest('PUT', `/api/pantry/${peanut}`, { onHand: true }))
  let r = await review()
  expect(r.recipes[1]!.rows.find((x) => x.name === 'peanut butter')).toMatchObject({ inPantry: true, choice: null })

  await generate()
  expect(items(await list())['peanut butter']!.onHand).toBe(true)
  r = await choose([
    { key: keyOf(r, 'peanut butter'), choice: 'get' },
    { key: keyOf(r, 'butter'), choice: 'have' },
  ])
  const byName = items(await list())
  expect(byName['peanut butter']!.onHand).toBe(false)
  expect(byName.butter!.onHand).toBe(true)
  const pantry = await testDb.db
    .prepare(`SELECT i.name, p.on_hand FROM pantry p JOIN ingredients i ON i.id = p.ingredient_id ORDER BY i.name`)
    .all<{ name: string; on_hand: number }>()
  expect(pantry.results).toEqual([{ name: 'peanut butter', on_hand: 1 }])
})

it('finishes when every non-basic ingredient has a choice, and reopens for a new dinner', async () => {
  await twoDinners()
  let r = await review()
  r = await choose(r.recipes.flatMap((x) => x.rows.filter((row) => !row.basic).map((row) => ({ key: row.key, choice: 'get' }))))
  expect(reviewProgress(r)).toMatchObject({ finished: true, done: 2, undecided: 0 })
  expect(r.hasChoices).toBe(true)

  const tacos = await recipe({ title: 'Tacos', ingredients: [{ rawText: '8 tortillas' }, { rawText: '1 cup sour cream' }] })
  await plan(2, tacos.id)
  r = await review()
  expect(reviewProgress(r)).toMatchObject({ finished: false, undecided: 1 })
  expect(r.recipes.find((x) => x.title === 'Tacos')!.rows.find((x) => x.name === 'sour cream')!.choice).toBe('get')
})

it('rebuilds a list when the plan changed since it was built, keeping what is in the cart', async () => {
  const { thai } = await twoDinners()
  let w = await generate()
  const peanut = items(w)['peanut butter']!
  await json(devRequest('PATCH', `/api/shopping/items/${peanut.id}`, { checked: true }))

  await testDb.db.prepare('DELETE FROM plan_slots WHERE recipe_id = ?1').bind(thai.id).run()
  const tacos = await recipe({ title: 'Tacos', ingredients: [{ rawText: '8 tortillas' }] })
  await plan(2, tacos.id)

  w = await list()
  const byName = items(w)
  expect(byName.tortillas).toBeDefined()
  expect(byName.cilantro).toBeUndefined()
  expect(byName['peanut butter']).toMatchObject({ id: peanut.id })
  expect(byName['peanut butter']!.checkedAt).not.toBeNull()
  expect(byName.zucchini!.amount).toBe('3')
})

it('"Add to groceries" adds only what is missing, never unchecks, and leaves the pantry alone', async () => {
  const { bake } = await twoDinners()
  const w = await generate()
  const chicken = items(w)['rotisserie chicken']!
  await json(devRequest('PATCH', `/api/shopping/items/${chicken.id}`, { checked: true }))
  await testDb.db.prepare('DELETE FROM pantry').run()
  await testDb.db.prepare(`DELETE FROM shopping_items WHERE name = 'butter'`).run()

  const listId = w.lists[0]!.id
  const after = await json<ShoppingWeekResponse>(
    devRequest('POST', `/api/shopping/lists/${listId}/recipes/${bake.id}`, {}),
    201,
  )
  const byName = items(after)
  expect(byName['rotisserie chicken']!.checkedAt).not.toBeNull()
  expect(byName.butter).toMatchObject({ source: 'manual', amount: '½ cup', recipeIds: [bake.id] })
  expect(after.lists[0]!.items.filter((i) => i.name === 'zucchini')).toHaveLength(1)
  const pantryRows = await testDb.db.prepare('SELECT count(*) AS n FROM pantry').first<number>('n')
  expect(pantryRows).toBe(0)

  const missing = await call(env, devRequest('POST', `/api/shopping/lists/${listId}/recipes/nope`, {}))
  expect(missing.status).toBe(404)
})

it('rejects a swap without a name', async () => {
  const res = await call(env, devRequest('PUT', `/api/weeks/${WEEK}/groceries/choices`, { choices: [{ key: 'i:1', choice: 'swap' }] }))
  expect(res.status).toBe(400)
})
