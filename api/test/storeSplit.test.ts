import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import type { Recipe } from '../../shared/schema'
import type { PinnedIngredient, ShoppingItemView, ShoppingWeekResponse } from '../../shared/shopping'
import { itemStoreId, splitByStore } from '../../shared/shopping/store'
import { call, devEnv, devRequest } from './helpers'
import { createTestDb, type TestDb } from './setup/testDb'

const WALMART = { id: 1, isDefault: true }
const PUBLIX = { id: 2, isDefault: false }
const STORES = [WALMART, PUBLIX]
const ALDI = 3

describe('itemStoreId', () => {
  it.each([
    ['no pin: the default store', null, null, WALMART.id],
    ['pinned to Publix', null, PUBLIX.id, PUBLIX.id],
    ['moved to Publix this week', PUBLIX.id, null, PUBLIX.id],
    ['moved back to Walmart this week, pinned to Publix', WALMART.id, PUBLIX.id, WALMART.id],
    ['pinned to a hidden store: the default', null, ALDI, WALMART.id],
  ] as const)('%s', (_name, override, pin, expected) => {
    expect(itemStoreId(override, pin, STORES)).toBe(expected)
  })
})

describe('splitByStore', () => {
  it('groups items under each store in order, with unknown stores at the default', () => {
    const items = [
      { name: 'bread', storeId: WALMART.id },
      { name: 'turkey', storeId: PUBLIX.id },
      { name: 'eggs', storeId: ALDI },
      { name: 'milk', storeId: null },
    ]
    expect(splitByStore(items, STORES).map((g) => [g.store.id, g.items.map((i) => i.name)])).toEqual([
      [WALMART.id, ['bread', 'eggs', 'milk']],
      [PUBLIX.id, ['turkey']],
    ])
  })
})

describe('API', () => {
  let testDb: TestDb
  let env: Env
  beforeEach(async () => {
    testDb = await createTestDb()
    env = devEnv(testDb.db)
  })
  afterEach(async () => {
    await testDb.dispose()
  })

  const WEEK = '2026-11-29'
  async function json<T>(req: Request, status = 200): Promise<T> {
    const res = await call(env, req)
    expect(res.status, await res.clone().text()).toBe(status)
    return (await res.json()) as T
  }
  const byName = (w: ShoppingWeekResponse) => Object.fromEntries(w.lists[0].items.map((i) => [i.name, i]))
  const move = (items: Array<{ id: number; storeId: number }>, remember: boolean, status = 200) =>
    json<ShoppingWeekResponse>(devRequest('PUT', `/api/weeks/${WEEK}/shopping/stores`, { items, remember }), status)
  const check = (id: number, checked = true) => json<ShoppingItemView>(devRequest('PATCH', `/api/shopping/items/${id}`, { checked }))

  async function plannedWeek() {
    const r = await json<Recipe>(
      devRequest('POST', '/api/recipes', {
        title: 'Turkey Club',
        ingredients: [{ rawText: '1 lb sliced deli turkey' }, { rawText: '8 slices wheat bread' }, { rawText: '1 tbsp mustard' }],
      }),
      201,
    )
    const now = Date.now()
    await testDb.db.batch([
      testDb.db.prepare('INSERT INTO weeks (id, created_at, updated_at) VALUES (?1, ?2, ?2)').bind(WEEK, now),
      testDb.db
        .prepare(`INSERT INTO plan_slots (week_id, day, meal, kind, recipe_id, updated_at) VALUES (?1, 1, 'dinner', 'recipe', ?2, ?3)`)
        .bind(WEEK, r.id, now),
    ])
    const week = await json<ShoppingWeekResponse>(devRequest('POST', `/api/weeks/${WEEK}/shopping/generate`, {}))
    const store = (name: string) => week.stores.find((s) => s.name === name)!
    return { week, walmart: store('Walmart'), publix: store('Publix'), turkeyId: r.ingredients[0].ingredientId! }
  }

  it('shows Walmart then Publix, with Aldi hidden, and Walmart searchable', async () => {
    const { week } = await plannedWeek()
    expect(week.stores.map((s) => [s.name, s.searchUrl])).toEqual([
      ['Walmart', 'https://www.walmart.com/search?q='],
      ['Publix', null],
    ])
    const aldi = await testDb.db.prepare(`SELECT id FROM stores WHERE name = 'Aldi'`).first<number>('id')
    expect((await call(env, devRequest('PUT', `/api/ingredients/1/store`, { storeId: aldi }))).status).toBe(400)
  })

  it('puts every item at Walmart until it is pinned to Publix', async () => {
    const { week, walmart, publix, turkeyId } = await plannedWeek()
    expect(week.lists[0].items.map((i) => i.storeId)).toEqual([walmart.id, walmart.id, walmart.id])

    const pinned = await json<PinnedIngredient>(devRequest('PUT', `/api/ingredients/${turkeyId}/store`, { storeId: publix.id }))
    expect(pinned.storeId).toBe(publix.id)
    const after = await json<ShoppingWeekResponse>(devRequest('GET', `/api/weeks/${WEEK}/shopping`))
    expect(byName(after)['sliced deli turkey'].storeId).toBe(publix.id)

    const back = await json<PinnedIngredient>(devRequest('PUT', `/api/ingredients/${turkeyId}/store`, { storeId: walmart.id }))
    expect(back.storeId).toBeNull()
  })

  it('remembers a move from Which store for next week', async () => {
    const { week, walmart, publix, turkeyId } = await plannedWeek()
    const turkey = byName(week)['sliced deli turkey']
    const moved = await move([{ id: turkey.id, storeId: publix.id }], true)
    expect(byName(moved)['sliced deli turkey'].storeId).toBe(publix.id)
    const pin = await testDb.db.prepare('SELECT store_id FROM ingredients WHERE id = ?1').bind(turkeyId).first<number | null>('store_id')
    expect(pin).toBe(publix.id)

    const backAgain = await move([{ id: turkey.id, storeId: walmart.id }], true)
    expect(byName(backAgain)['sliced deli turkey'].storeId).toBe(walmart.id)
    expect(await testDb.db.prepare('SELECT store_id FROM ingredients WHERE id = ?1').bind(turkeyId).first('store_id')).toBeNull()
  })

  it('moves what Walmart did not have to Publix for this week only', async () => {
    const { week, walmart, publix } = await plannedWeek()
    const { mustard, 'wheat bread': bread } = byName(week)
    const moved = await move([{ id: mustard.id, storeId: publix.id }], false)
    expect(byName(moved).mustard).toMatchObject({ storeId: publix.id, usualStoreId: walmart.id })
    expect(byName(moved)['wheat bread'].storeId).not.toBe(publix.id)
    const pins = await testDb.db.prepare('SELECT count(*) AS n FROM ingredients WHERE store_id IS NOT NULL').first<number>('n')
    expect(pins).toBe(0)

    const rebuilt = await json<ShoppingWeekResponse>(devRequest('POST', `/api/weeks/${WEEK}/shopping/generate`, {}))
    expect(byName(rebuilt).mustard.storeId).toBe(publix.id)
    expect(byName(rebuilt)['wheat bread'].id).toBe(bread.id)

    const remembered = await move([{ id: mustard.id, storeId: walmart.id }], true)
    expect(byName(remembered).mustard).toMatchObject({ storeId: walmart.id, usualStoreId: walmart.id })
    const toPublix = await move([{ id: mustard.id, storeId: publix.id }], true)
    expect(byName(toPublix).mustard).toMatchObject({ storeId: publix.id, usualStoreId: publix.id })
    const override = await testDb.db.prepare('SELECT store_id FROM shopping_items WHERE id = ?1').bind(mustard.id).first('store_id')
    expect(override).toBeNull()
  })

  it('keeps check marks with the store the item is bought at', async () => {
    const { week, walmart, publix } = await plannedWeek()
    const { 'wheat bread': bread, 'sliced deli turkey': turkey } = byName(week)
    await move([{ id: turkey.id, storeId: publix.id }], true)

    await check(bread.id)
    await check(turkey.id)
    const events = await testDb.db
      .prepare('SELECT item_id AS itemId, store_id AS storeId FROM check_events ORDER BY item_id')
      .all<{ itemId: number; storeId: number }>()
    expect(events.results).toEqual(
      [
        { itemId: bread.id, storeId: walmart.id },
        { itemId: turkey.id, storeId: publix.id },
      ].sort((a, b) => a.itemId - b.itemId),
    )

    const now = await json<ShoppingWeekResponse>(devRequest('GET', `/api/weeks/${WEEK}/shopping`))
    const checkedAt = (storeId: number) =>
      now.lists[0].items.filter((i) => i.storeId === storeId && i.checkedAt !== null).map((i) => i.name)
    expect(checkedAt(walmart.id)).toEqual(['wheat bread'])
    expect(checkedAt(publix.id)).toEqual(['sliced deli turkey'])
    expect(byName(now).mustard.checkedAt).toBeNull()

    const moved = await move([{ id: bread.id, storeId: publix.id }], false)
    expect(byName(moved)['wheat bread']).toMatchObject({ storeId: publix.id, checkedAt: null })
    expect(byName(moved)['sliced deli turkey'].checkedAt).not.toBeNull()
  })

  it('adds an item at the store it was added from', async () => {
    const { week, publix } = await plannedWeek()
    const added = await json<ShoppingWeekResponse>(
      devRequest('POST', `/api/shopping/lists/${week.lists[0].id}/items`, { name: 'rotisserie chicken', storeId: publix.id }),
      201,
    )
    expect(byName(added)['rotisserie chicken'].storeId).toBe(publix.id)
  })

  it('refuses a hidden store and items from another week', async () => {
    const { week } = await plannedWeek()
    const aldi = (await testDb.db.prepare(`SELECT id FROM stores WHERE name = 'Aldi'`).first<number>('id'))!
    await move([{ id: week.lists[0].items[0].id, storeId: aldi }], false, 400)
    await move([{ id: 99999, storeId: week.stores[1].id }], false, 404)
  })
})
