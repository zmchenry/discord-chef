import { afterEach, beforeEach, expect, it } from 'vitest'

import type { BreakfastLunchSettings, BreakfastOptions, FillBreakfastLunchResponse } from '../../shared/guidedDinners'
import { weekDates } from '../../shared/planningApi'
import type { Recipe, RecipeInput } from '../../shared/schema'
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
const create = (title: string, tags: string[]) =>
  json<Recipe>(devRequest('POST', '/api/recipes', { title, tags, ingredients: [] } satisfies RecipeInput), 201)

const at = (r: { week: { slots: FillBreakfastLunchResponse['week']['slots'] } }, date: string, meal: string) => {
  const s = r.week.slots.find((x) => x.date === date && x.meal === meal)
  return !s ? '-' : s.kind === 'recipe' ? s.recipe!.title : s.kind
}
const W1 = '2026-11-22'
const DAYS = ['2026-11-22', '2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27', '2026-11-28']
const breakfasts = (r: { week: { slots: FillBreakfastLunchResponse['week']['slots'] } }, week = W1) =>
  weekDates(week).map((d) => at(r, d, 'breakfast'))
const fill = (week: string, body: object = {}) =>
  json<FillBreakfastLunchResponse>(devRequest('POST', `/api/weeks/${week}/fill-breakfast-lunch`, body))

async function household() {
  const r = {
    oats: await create('Overnight Oats', ['breakfast', 'make-ahead']),
    yogurt: await create('Yogurt', ['breakfast', 'fast']),
    toast: await create('Toast', ['breakfast', 'fast']),
    bagel: await create('Bagel', ['breakfast', 'fast']),
    muffins: await create('Muffins', ['breakfast', 'fast']),
    pancakes: await create('Pancakes', ['breakfast', 'weekend']),
    omelets: await create('Omelets', ['breakfast']),
    turkey: await create('Turkey and Cheese with Veggies', ['lunch']),
    chili: await create('Chili', ['dinner', 'makes-leftovers']),
  }
  return r
}

it('defaults the breakfast lists from tags, and saves lists and usually-out days', async () => {
  const r = await household()
  const defaults = await json<BreakfastLunchSettings>(devRequest('GET', '/api/settings/breakfast-lunch'))
  expect(defaults.breakfastsAreDefault).toBe(true)
  expect(defaults.weekdayBreakfasts.map((b) => b.title)).toEqual(['Bagel', 'Muffins', 'Overnight Oats', 'Toast', 'Yogurt'])
  expect(defaults.weekendBreakfasts.map((b) => b.title)).toEqual(['Omelets', 'Pancakes'])
  expect(defaults.weekdayBreakfasts.find((b) => b.title === 'Overnight Oats')).toMatchObject({ makeAhead: true, lastHad: null })

  const saved = await json<BreakfastLunchSettings>(
    devRequest('PUT', '/api/settings/breakfast-lunch', {
      weekdayBreakfasts: [r.yogurt.id, r.oats.id],
      weekendBreakfasts: [r.pancakes.id],
      outDays: [3, 3, 6],
      lunchStaples: [],
    }),
  )
  expect(saved).toMatchObject({ breakfastsAreDefault: false, outDays: [3, 6], staplesIsDefault: true })
  expect(saved.weekdayBreakfasts.map((b) => b.title)).toEqual(['Yogurt', 'Overnight Oats'])

  const added = await json<BreakfastLunchSettings>(devRequest('POST', '/api/settings/breakfast-lunch/add', { recipeId: r.omelets.id }))
  expect(added.weekdayBreakfasts.map((b) => b.title)).toEqual(['Yogurt', 'Overnight Oats', 'Omelets'])
  const again = await json<BreakfastLunchSettings>(devRequest('POST', '/api/settings/breakfast-lunch/add', { recipeId: r.omelets.id }))
  expect(again.weekdayBreakfasts).toHaveLength(3)
})

it('fills weekday and weekend breakfasts with no repeats, longest ago first, and lunches from leftovers or staples', async () => {
  const r = await household()
  await json(devRequest('PUT', `/api/weeks/${W1}/slots/2026-11-23/dinner`, { kind: 'recipe', recipeId: r.chili.id }))
  const one = await fill(W1)
  expect(one.filled).toBe(14)
  expect(breakfasts(one)).toEqual(['Omelets', 'Bagel', 'Muffins', 'Overnight Oats', 'Toast', 'Yogurt', 'Pancakes'])
  expect(at(one, '2026-11-24', 'lunch')).toBe('leftovers')
  expect(one.leftoversFrom).toEqual({ '2026-11-24': 'Chili' })
  expect(at(one, '2026-11-25', 'lunch')).toBe('Turkey and Cheese with Veggies')
  expect(one.week.slots.filter((s) => s.meal !== 'dinner').every((s) => s.source === 'auto')).toBe(true)
  expect((await fill(W1)).filled).toBe(0)

  const W2 = '2026-11-29'
  const options = await json<BreakfastOptions>(devRequest('GET', `/api/weeks/${W2}/breakfast-options`))
  expect(options.weekday.map((o) => [o.title, o.lastHad])).toEqual([
    ['Bagel', '2026-11-23'],
    ['Muffins', '2026-11-24'],
    ['Overnight Oats', '2026-11-25'],
    ['Toast', '2026-11-26'],
    ['Yogurt', '2026-11-27'],
  ])
  const two = await fill(W2)
  expect(breakfasts(two, W2).slice(1, 6)).toEqual(['Bagel', 'Muffins', 'Overnight Oats', 'Toast', 'Yogurt'])
  expect(at(two, W2, 'breakfast')).toBe('Omelets')
})

it('plans usually-out mornings as out, and Make puts a breakfast back', async () => {
  const r = await household()
  await json(
    devRequest('PUT', '/api/settings/breakfast-lunch', {
      weekdayBreakfasts: [r.yogurt.id, r.oats.id, r.toast.id],
      weekendBreakfasts: [r.pancakes.id],
      outDays: [3],
      lunchStaples: [],
    }),
  )
  const filled = await fill(W1)
  expect(at(filled, '2026-11-25', 'breakfast')).toBe('eat_out')
  const made = await fill(W1, { make: '2026-11-25' })
  expect(made.filled).toBe(1)
  expect(at(made, '2026-11-25', 'breakfast')).not.toBe('eat_out')
  expect(made.week.slots.find((s) => s.date === '2026-11-25' && s.meal === 'breakfast')!.kind).toBe('recipe')
  expect(await json(devRequest('POST', `/api/weeks/${W1}/fill-breakfast-lunch`, { make: '2026-12-25' }), 404)).toBeTruthy()
})

it('shuffle re-picks the auto breakfasts and keeps out mornings and hand-picked ones', async () => {
  const r = await household()
  await json(
    devRequest('PUT', '/api/settings/breakfast-lunch', {
      weekdayBreakfasts: [r.yogurt.id, r.oats.id, r.toast.id, r.bagel.id, r.muffins.id],
      weekendBreakfasts: [r.pancakes.id, r.omelets.id],
      outDays: [],
      lunchStaples: [],
    }),
  )
  await json(devRequest('PUT', `/api/weeks/${W1}/slots/2026-11-25/breakfast`, { kind: 'eat_out' }))
  await json(devRequest('PUT', `/api/weeks/${W1}/slots/2026-11-26/breakfast`, { kind: 'recipe', recipeId: r.muffins.id }))
  const before = breakfasts(await fill(W1))
  const after = await fill(W1, { shuffle: true })
  const now = breakfasts(after)
  expect(now[3]).toBe('eat_out')
  expect(now[4]).toBe('Muffins')
  expect(after.filled).toBe(5)
  expect(new Set(now.slice(1, 6)).size).toBe(5)
  expect([before[1], before[2], before[5]]).not.toContain(now[1])
})

it('Replan and Auto-fill fill breakfasts by the same rule and never replace a planned breakfast or lunch', async () => {
  const r = await household()
  await json(devRequest('PUT', `/api/weeks/${W1}/slots/2026-11-22/dinner`, { kind: 'recipe', recipeId: r.chili.id }))
  const flow = await fill(W1)
  const flowB = breakfasts(flow)
  const lunches = (x: typeof flow) => DAYS.map((d) => at(x, d, 'lunch'))
  const flowL = lunches(flow)

  for (const keep of ['mine', 'locked'] as const) {
    const replanned = await json<{ slots: FillBreakfastLunchResponse['week']['slots'] }>(
      devRequest('POST', `/api/weeks/${W1}/replan`, { keep }),
    )
    expect(breakfasts({ week: replanned })).toEqual(flowB)
    expect(lunches({ week: replanned } as never)).toEqual(flowL)
  }

  const W2 = '2026-11-29'
  const auto = await json<{ slots: FillBreakfastLunchResponse['week']['slots'] }>(devRequest('POST', `/api/weeks/${W2}/autofill`, {}))
  const w2 = weekDates(W2).map((d) => auto.slots.find((s) => s.meal === 'breakfast' && s.date === d))
  expect(w2.every((s) => s && s.source === 'auto' && s.kind === 'recipe')).toBe(true)
  expect(w2[1]!.recipe!.title).toBe('Bagel')
  expect(w2[0]!.recipe!.title).toBe('Omelets')
})

it('never fills over a typed breakfast or lunch', async () => {
  await create('Overnight Oats', ['breakfast'])
  await create('Turkey Sandwich', ['lunch'])
  const W = W1
  await json(devRequest('PUT', `/api/weeks/${W}/slots/2026-11-24/breakfast`, { kind: 'custom', freeText: 'bagels' }))
  await json(devRequest('PUT', `/api/weeks/${W}/slots/2026-11-24/lunch`, { kind: 'custom', linkUrl: 'https://a.example/salad' }))
  const typedOn24 = (r: FillBreakfastLunchResponse) =>
    r.week.slots
      .filter((s) => s.date === '2026-11-24' && s.meal !== 'dinner')
      .map(({ meal, kind, freeText, linkUrl }) => ({ meal, kind, freeText, linkUrl }))
  const expected = [
    { meal: 'breakfast', kind: 'custom', freeText: 'bagels', linkUrl: null },
    { meal: 'lunch', kind: 'custom', freeText: null, linkUrl: 'https://a.example/salad' },
  ]

  const filled = await json<FillBreakfastLunchResponse>(devRequest('POST', `/api/weeks/${W}/fill-breakfast-lunch`, {}))
  expect(filled.filled).toBe(12)
  expect(typedOn24(filled)).toEqual(expected)

  const refilled = await json<FillBreakfastLunchResponse>(devRequest('POST', `/api/weeks/${W}/fill-breakfast-lunch`, { refill: true }))
  expect(typedOn24(refilled)).toEqual(expected)
})
