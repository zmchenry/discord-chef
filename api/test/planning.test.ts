import { afterEach, beforeEach, expect, it } from 'vitest'

import type { Recipe, RecipeInput } from '../../shared/schema'
import type { CalendarSettings, Suggestion, WeekView } from '../../shared/planningApi'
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

async function json<T>(req: Request, status = 200): Promise<T> {
  const res = await call(env, req)
  expect(res.status, await res.clone().text()).toBe(status)
  return (await res.json()) as T
}

const recipe = (title: string, tags: string[], ingredients: string[]): RecipeInput => ({
  title,
  tags,
  ingredients: ingredients.map((rawText) => ({ rawText })),
})

const WEEK = '2026-11-22' // a Sunday

it('plans a week: get, set a slot, auto-fill, suggestions, finish', async () => {
  const tacos = await json<Recipe>(devRequest('POST', '/api/recipes', recipe('Tacos', ['dinner'], ['tortillas', 'peppers'])), 201)
  await json<Recipe>(devRequest('POST', '/api/recipes', recipe('Fajitas', ['dinner'], ['tortillas', 'peppers'])), 201)
  await json<Recipe>(devRequest('POST', '/api/recipes', recipe('Oatmeal', ['breakfast'], ['oats'])), 201)
  await json<Recipe>(devRequest('POST', '/api/recipes', recipe('Turkey Sandwich', ['lunch'], ['bread'])), 201)

  // A week that is not a Sunday does not exist.
  expect((await call(env, devRequest('GET', '/api/weeks/2026-11-23'))).status).toBe(404)

  const empty = await json<WeekView>(devRequest('GET', `/api/weeks/${WEEK}`))
  expect(empty).toMatchObject({ id: WEEK, status: 'draft', slots: [], calendar: 'none' })
  expect(empty.days.map((d) => d.date)).toEqual([
    '2026-11-22', '2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27', '2026-11-28',
  ])
  expect(empty.summary).toMatchObject({ filled: 0, total: 21 })

  const set = await json<WeekView>(
    devRequest('PUT', `/api/weeks/${WEEK}/slots/2026-11-24/dinner`, { kind: 'recipe', recipeId: tacos.id, locked: true }),
  )
  expect(set.slots).toEqual([
    expect.objectContaining({ date: '2026-11-24', meal: 'dinner', kind: 'recipe', source: 'manual', locked: true, recipe: expect.objectContaining({ title: 'Tacos' }) }),
  ])

  const filled = await json<WeekView>(new Request(`https://chef.zmchenry.com/api/weeks/${WEEK}/autofill`, {
    method: 'POST',
    headers: { 'x-dev-user-id': 'zach@example.com', 'content-type': 'application/json' },
  }))
  // Empty slots get filled as 'auto'; the locked Tuesday dinner is untouched.
  expect(filled.summary.filled).toBeGreaterThan(3)
  expect(filled.slots.find((s) => s.date === '2026-11-24' && s.meal === 'dinner')).toMatchObject({ recipeId: tacos.id, source: 'manual' })
  expect(filled.slots.filter((s) => s.source === 'auto')).toHaveLength(filled.summary.filled - 1)
  for (const s of filled.summary.shared) expect(s.name).not.toBe('ingredient')

  const { suggestions } = await json<{ suggestions: Suggestion[] }>(
    devRequest('GET', `/api/weeks/${WEEK}/suggestions?date=2026-11-25&meal=dinner`),
  )
  expect(suggestions.map((s) => s.title).sort()).toEqual(['Fajitas', 'Tacos'])
  const searched = await json<{ suggestions: Suggestion[] }>(
    devRequest('GET', `/api/weeks/${WEEK}/suggestions?date=2026-11-25&meal=dinner&q=oat`),
  )
  expect(searched.suggestions.map((s) => s.title)).toEqual(['Oatmeal'])

  const cleared = await json<WeekView>(devRequest('DELETE', `/api/weeks/${WEEK}/slots/2026-11-24/dinner`))
  expect(cleared.summary.filled).toBe(filled.summary.filled - 1)

  const done = await json<WeekView>(new Request(`https://chef.zmchenry.com/api/weeks/${WEEK}/finish`, {
    method: 'POST',
    headers: { 'x-dev-user-id': 'zach@example.com', 'content-type': 'application/json' },
  }))
  expect(done.status).toBe('planned')
})

it('replans a week: keeps your picks by default, or only locked ones', async () => {
  const tacos = await json<Recipe>(devRequest('POST', '/api/recipes', recipe('Tacos', ['dinner'], ['tortillas'])), 201)
  await json<Recipe>(devRequest('POST', '/api/recipes', recipe('Fajitas', ['dinner'], ['tortillas'])), 201)
  await json<WeekView>(devRequest('PUT', `/api/weeks/${WEEK}/slots/2026-11-24/dinner`, { kind: 'recipe', recipeId: tacos.id, locked: true }))
  const post = (path: string) =>
    new Request(`https://chef.zmchenry.com/api/weeks/${WEEK}/${path}`, {
      method: 'POST',
      headers: { 'x-dev-user-id': 'zach@example.com', 'content-type': 'application/json' },
    })
  const filled = await json<WeekView>(post('autofill'))
  expect(filled.summary.filled).toBeGreaterThan(1)

  // A manual, unlocked pick: kept by a default replan, cleared by 'locked'.
  await json<WeekView>(devRequest('PUT', `/api/weeks/${WEEK}/slots/2026-11-25/dinner`, { kind: 'eat_out' }))
  const postBody = (path: string, body: unknown) =>
    new Request(`https://chef.zmchenry.com/api/weeks/${WEEK}/${path}`, {
      method: 'POST',
      headers: { 'x-dev-user-id': 'zach@example.com', 'content-type': 'application/json' },
      body: JSON.stringify(body),
    })
  const mine = await json<WeekView>(postBody('replan', { keep: 'mine' }))
  expect(mine.slots.find((s) => s.date === '2026-11-25' && s.meal === 'dinner')).toMatchObject({ kind: 'eat_out', source: 'manual' })
  expect(mine.slots.find((s) => s.date === '2026-11-24' && s.meal === 'dinner')).toMatchObject({ recipeId: tacos.id, locked: true })
  expect(mine.summary.filled).toBe(filled.summary.filled) // auto picks redone, not dropped

  // Clear an auto pick by hand, then replan keeping only locked: the manual eat-out goes too.
  const lockedOnly = await json<WeekView>(postBody('replan', { keep: 'locked' }))
  expect(lockedOnly.slots.find((s) => s.date === '2026-11-25' && s.meal === 'dinner')?.source).not.toBe('manual')
  expect(lockedOnly.slots.find((s) => s.date === '2026-11-24' && s.meal === 'dinner')).toMatchObject({ recipeId: tacos.id, locked: true })
})

it('flags a finished week as changed when a slot is edited, until it is finished again', async () => {
  const tacos = await json<Recipe>(devRequest('POST', '/api/recipes', recipe('Tacos', ['dinner'], ['tortillas'])), 201)
  const fajitas = await json<Recipe>(devRequest('POST', '/api/recipes', recipe('Fajitas', ['dinner'], ['tortillas'])), 201)
  const post = (path: string) =>
    new Request(`https://chef.zmchenry.com/api/weeks/${WEEK}/${path}`, {
      method: 'POST',
      headers: { 'x-dev-user-id': 'zach@example.com', 'content-type': 'application/json' },
    })
  await json<WeekView>(devRequest('PUT', `/api/weeks/${WEEK}/slots/2026-11-24/dinner`, { kind: 'recipe', recipeId: tacos.id }))
  const done = await json<WeekView>(post('finish'))
  expect(done).toMatchObject({ status: 'planned', changedSinceFinish: false })

  // Locking doesn't change what's bought, so it isn't a change.
  const locked = await json<WeekView>(devRequest('PUT', `/api/weeks/${WEEK}/slots/2026-11-24/dinner`, { kind: 'recipe', recipeId: tacos.id, locked: true }))
  expect(locked.changedSinceFinish).toBe(false)

  const edited = await json<WeekView>(devRequest('PUT', `/api/weeks/${WEEK}/slots/2026-11-24/dinner`, { kind: 'recipe', recipeId: fajitas.id }))
  expect(edited.changedSinceFinish).toBe(true)
  expect((await json<WeekView>(post('finish'))).changedSinceFinish).toBe(false)
})

it('never returns the calendar address', async () => {
  const saved = await json<CalendarSettings>(
    devRequest('PUT', '/api/settings/calendar', { icalUrl: 'webcal://calendar.example.com/secret/basic.ics' }),
  )
  expect(saved).toEqual({ configured: true, host: 'calendar.example.com', fetchedAt: null, eventCount: null, error: null })
  expect(await json(devRequest('GET', '/api/settings/household'))).toEqual({ people: ['Zach', 'Liz'] })
})

const TYPED = `/api/weeks/${WEEK}/slots/2026-11-24/dinner`
const typedMeal = { kind: 'custom', freeText: 'tacos', linkUrl: 'https://www.instagram.com/reel/abc/' }
const postJson = (path: string, body?: unknown) =>
  new Request(`https://chef.zmchenry.com/api/weeks/${WEEK}/${path}`, {
    method: 'POST',
    headers: { 'x-dev-user-id': 'zach@example.com', 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

it('sets, edits and clears a typed meal', async () => {
  const set = await json<WeekView>(devRequest('PUT', TYPED, typedMeal))
  expect(set.slots).toEqual([
    expect.objectContaining({
      kind: 'custom',
      recipeId: null,
      recipe: null,
      freeText: 'tacos',
      linkUrl: 'https://www.instagram.com/reel/abc/',
      source: 'manual',
    }),
  ])
  expect(set.summary.filled).toBe(1)

  const edited = await json<WeekView>(devRequest('PUT', TYPED, { ...typedMeal, freeText: 'fish tacos' }))
  expect(edited.slots[0]).toMatchObject({ freeText: 'fish tacos', source: 'manual' })

  const cleared = await json<WeekView>(devRequest('DELETE', TYPED))
  expect(cleared.slots).toEqual([])

  expect((await call(env, devRequest('PUT', TYPED, { kind: 'custom' }))).status).toBe(400)
})

it('a typed meal is always manual', async () => {
  const set = await json<WeekView>(devRequest('PUT', TYPED, { kind: 'custom', freeText: 'tacos', source: 'suggested' }))
  expect(set.slots[0]).toMatchObject({ kind: 'custom', freeText: 'tacos', source: 'manual' })
})

it('a recipe picked over a typed meal clears its text', async () => {
  const tacos = await json<Recipe>(devRequest('POST', '/api/recipes', recipe('Tacos', ['dinner'], ['tortillas'])), 201)
  await json<WeekView>(devRequest('PUT', TYPED, typedMeal))
  const swapped = await json<WeekView>(devRequest('PUT', TYPED, { kind: 'recipe', recipeId: tacos.id }))
  expect(swapped.slots[0]).toMatchObject({ kind: 'recipe', recipeId: tacos.id, freeText: null, linkUrl: null })
})

it('planning leaves a typed meal alone', async () => {
  await json<Recipe>(devRequest('POST', '/api/recipes', recipe('Tacos', ['dinner'], ['tortillas'])), 201)
  await json<Recipe>(devRequest('POST', '/api/recipes', recipe('Fajitas', ['dinner'], ['tortillas'])), 201)
  await json<WeekView>(devRequest('PUT', TYPED, typedMeal))
  const typedSlot = (v: WeekView) => v.slots.find((s) => s.date === '2026-11-24' && s.meal === 'dinner')

  expect(typedSlot(await json<WeekView>(postJson('autofill')))).toMatchObject({ kind: 'custom', freeText: 'tacos' })

  const { suggestions } = await json<{ suggestions: Suggestion[] }>(
    devRequest('GET', `/api/weeks/${WEEK}/suggestions?date=2026-11-24&meal=dinner`),
  )
  expect(suggestions.length).toBeGreaterThan(0)

  expect(typedSlot(await json<WeekView>(postJson('replan', { keep: 'mine' })))).toMatchObject({ kind: 'custom', freeText: 'tacos' })
  expect(typedSlot(await json<WeekView>(postJson('replan', { keep: 'locked' })))).not.toMatchObject({ kind: 'custom' })
})

it('attaching a recipe after finishing reports the change', async () => {
  const tacos = await json<Recipe>(devRequest('POST', '/api/recipes', recipe('Tacos', ['dinner'], ['tortillas'])), 201)
  await json<WeekView>(devRequest('PUT', TYPED, typedMeal))
  expect(await json<WeekView>(postJson('finish'))).toMatchObject({ status: 'planned', changedSinceFinish: false })

  const retyped = await json<WeekView>(devRequest('PUT', TYPED, { ...typedMeal, freeText: 'fish tacos' }))
  expect(retyped.changedSinceFinish).toBe(false)

  const attached = await json<WeekView>(devRequest('PUT', TYPED, { kind: 'recipe', recipeId: tacos.id }))
  expect(attached.changedSinceFinish).toBe(true)
})
