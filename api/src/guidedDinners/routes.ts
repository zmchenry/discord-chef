import { Hono, type Context } from 'hono'
import { zValidator } from '@hono/zod-validator'
import type { ZodTypeAny } from 'zod'

import {
  addBreakfastInputSchema,
  breakfastLunchInputSchema,
  fillBreakfastLunchInputSchema,
  type BreakfastLunchSettings,
  type BreakfastOption,
  type BreakfastOptions,
  type FillBreakfastLunchInput,
  type FillBreakfastLunchResponse,
  type RecipeRef,
} from '../../../shared/guidedDinners'
import {
  defaultBreakfastLists,
  defaultStaples,
  dinnerBefore,
  fillBreakfastLunch,
  LIST_MAX,
  MAKE_AHEAD_TAG,
  type BLRecipe,
  type BreakfastLists,
} from '../../../shared/planning/breakfastLunch'
import type { Meal } from '../../../shared/schema'
import { addDays, weekDates, weekIdSchema } from '../../../shared/planningApi'
import type { ErrorResponse } from '../../../shared/schema'
import { getSetting, setSetting, totalMinutes, upsertSlotStatement } from '../planning/db'
import { loadWeek, weekView } from '../planning/routes'
import { requireSession, type AppEnv } from '../session'

const guided = new Hono<AppEnv>()
guided.use('/weeks/*', requireSession)
guided.use('/settings/*', requireSession)

const bad = (c: Context, issues: unknown[]) => c.json({ error: 'invalid', issues } satisfies ErrorResponse, 400)
const validJson = <T extends ZodTypeAny>(schema: T) =>
  zValidator('json', schema, (r, c) => {
    if (!r.success) return bad(c, r.error.issues)
  })

const BREAKFASTS = 'breakfast_lists'
const STAPLES = 'lunch_staples'
const NO_WEEK_YET = '9999-12-31'

function parseJson<T>(s: string | null): T | null {
  try {
    return s ? (JSON.parse(s) as T) : null
  } catch {
    return null
  }
}
const ids = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [])
const days = (v: unknown): number[] =>
  Array.isArray(v) ? v.filter((x): x is number => Number.isInteger(x) && x >= 0 && x <= 6) : []

type Row = BLRecipe & { icon: string | null }

async function listRecipes(db: D1Database, before: string = NO_WEEK_YET): Promise<Row[]> {
  const { results } = await db
    .prepare(
      `SELECT r.id, r.title, r.icon, r.servings, r.prep_minutes, r.cook_minutes,
         (SELECT json_group_array(t.tag) FROM recipe_tags t WHERE t.recipe_id = r.id) AS tags,
         (SELECT count(*) FROM plan_slots ps WHERE ps.recipe_id = r.id) AS times,
         (SELECT max(date(ps.week_id, '+' || ps.day || ' days')) FROM plan_slots ps
           WHERE ps.recipe_id = r.id AND ps.meal = 'breakfast' AND ps.week_id < ?1) AS last_breakfast
       FROM recipes r WHERE r.archived_at IS NULL ORDER BY r.title`,
    )
    .bind(before)
    .all<{
      id: string
      title: string
      icon: string | null
      servings: number | null
      prep_minutes: number | null
      cook_minutes: number | null
      tags: string
      times: number
      last_breakfast: string | null
    }>()
  return results.map((r) => ({
    id: r.id,
    title: r.title,
    icon: r.icon,
    servings: r.servings,
    totalMinutes: totalMinutes(r.prep_minutes, r.cook_minutes),
    tags: ids(parseJson(r.tags)),
    timesPlanned: r.times,
    lastBreakfast: r.last_breakfast,
  }))
}

export async function breakfastLists(db: D1Database, recipes: BLRecipe[]): Promise<{ lists: BreakfastLists; isDefault: boolean }> {
  const known = new Set(recipes.map((r) => r.id))
  const saved = parseJson<Record<string, unknown>>(await getSetting(db, BREAKFASTS))
  if (!saved) return { lists: defaultBreakfastLists(recipes), isDefault: true }
  return {
    lists: {
      weekday: ids(saved.weekday).filter((id) => known.has(id)),
      weekend: ids(saved.weekend).filter((id) => known.has(id)),
      outDays: days(saved.outDays),
    },
    isDefault: false,
  }
}

export async function breakfastIds(db: D1Database): Promise<string[]> {
  const { lists } = await breakfastLists(db, await listRecipes(db))
  return [...lists.weekday, ...lists.weekend]
}

async function effective(db: D1Database, recipes: Row[]) {
  const known = new Set(recipes.map((r) => r.id))
  const staples = ids(parseJson(await getSetting(db, STAPLES))).filter((id) => known.has(id))
  const breakfasts = await breakfastLists(db, recipes)
  return {
    breakfasts: breakfasts.lists,
    breakfastsAreDefault: breakfasts.isDefault,
    staples: staples.length ? staples : defaultStaples(recipes),
    staplesIsDefault: staples.length === 0,
  }
}

const option = (r: Row): BreakfastOption => ({
  id: r.id,
  title: r.title,
  icon: r.icon,
  minutes: r.totalMinutes,
  makeAhead: r.tags.includes(MAKE_AHEAD_TAG),
  lastHad: r.lastBreakfast ?? null,
})

function options(recipes: Row[], list: string[]): BreakfastOption[] {
  const byId = new Map(recipes.map((r) => [r.id, r]))
  return list.flatMap((id) => (byId.has(id) ? [option(byId.get(id)!)] : []))
}

async function settings(db: D1Database): Promise<BreakfastLunchSettings> {
  const recipes = await listRecipes(db)
  const byId = new Map(recipes.map((r) => [r.id, r]))
  const ref = (id: string): RecipeRef => ({ id, title: byId.get(id)!.title, icon: byId.get(id)!.icon })
  const e = await effective(db, recipes)
  return {
    weekdayBreakfasts: options(recipes, e.breakfasts.weekday),
    weekendBreakfasts: options(recipes, e.breakfasts.weekend),
    outDays: e.breakfasts.outDays,
    breakfastsAreDefault: e.breakfastsAreDefault,
    lunchStaples: e.staples.map(ref),
    staplesIsDefault: e.staplesIsDefault,
  }
}

const saveBreakfasts = (db: D1Database, lists: BreakfastLists) =>
  setSetting(
    db,
    BREAKFASTS,
    JSON.stringify({
      weekday: [...new Set(lists.weekday)],
      weekend: [...new Set(lists.weekend)],
      outDays: [...new Set(lists.outDays)].sort(),
    }),
  )

guided.get('/settings/breakfast-lunch', async (c) => c.json(await settings(c.env.DB)))

guided.put('/settings/breakfast-lunch', validJson(breakfastLunchInputSchema), async (c) => {
  const body = c.req.valid('json')
  await saveBreakfasts(c.env.DB, { weekday: body.weekdayBreakfasts, weekend: body.weekendBreakfasts, outDays: body.outDays })
  await setSetting(c.env.DB, STAPLES, body.lunchStaples.length ? JSON.stringify([...new Set(body.lunchStaples)]) : null)
  return c.json(await settings(c.env.DB))
})

guided.post('/settings/breakfast-lunch/add', validJson(addBreakfastInputSchema), async (c) => {
  const { recipeId } = c.req.valid('json')
  const db = c.env.DB
  const recipes = await listRecipes(db)
  const recipe = recipes.find((r) => r.id === recipeId)
  if (!recipe) return c.json({ error: 'not found' } satisfies ErrorResponse, 404)
  const { lists } = await breakfastLists(db, recipes)
  const key = recipe.tags.includes('weekend') ? 'weekend' : 'weekday'
  if (!lists.weekday.includes(recipeId) && !lists.weekend.includes(recipeId)) {
    lists[key] = [...lists[key], recipeId].slice(-LIST_MAX)
  }
  await saveBreakfasts(db, lists)
  return c.json(await settings(db))
})

guided.get('/weeks/:start/breakfast-options', async (c) => {
  const parsed = weekIdSchema.safeParse(c.req.param('start'))
  if (!parsed.success) return c.json({ error: 'not found' } satisfies ErrorResponse, 404)
  const recipes = await listRecipes(c.env.DB, parsed.data)
  const { lists } = await breakfastLists(c.env.DB, recipes)
  return c.json({ weekday: options(recipes, lists.weekday), weekend: options(recipes, lists.weekend) } satisfies BreakfastOptions)
})

const clearStatement = (db: D1Database, weekId: string, where: string, ...binds: unknown[]) =>
  db.prepare(`DELETE FROM plan_slots WHERE week_id = ?1 AND locked = 0 AND ${where}`).bind(weekId, ...binds)

export async function fillWeekBreakfastLunch(
  env: Env,
  weekId: string,
  userId: string | null,
  input: FillBreakfastLunchInput = {},
): Promise<{ filled: number; prevDinnerId: string | null; recipes: Row[] }> {
  const db = env.DB
  const dates = weekDates(weekId)
  let avoid: string[] = []
  let meals: Meal[] = ['breakfast', 'lunch']

  if (input.refill) {
    await clearStatement(db, weekId, "source = 'auto' AND meal IN ('breakfast', 'lunch')").run()
  } else if (input.shuffle) {
    const { results } = await db
      .prepare(
        "SELECT recipe_id FROM plan_slots WHERE week_id = ?1 AND locked = 0 AND source = 'auto' AND meal = 'breakfast' AND kind = 'recipe'",
      )
      .bind(weekId)
      .all<{ recipe_id: string }>()
    avoid = results.map((r) => r.recipe_id)
    await clearStatement(db, weekId, "source = 'auto' AND meal = 'breakfast' AND kind = 'recipe'").run()
    meals = ['breakfast']
  } else if (input.make) {
    await clearStatement(db, weekId, "meal = 'breakfast' AND day = ?2", dates.indexOf(input.make)).run()
    meals = ['breakfast']
  }

  const [w, recipes, prev] = await Promise.all([
    loadWeek(env, weekId),
    listRecipes(db, weekId),
    db
      .prepare("SELECT recipe_id FROM plan_slots WHERE week_id = ?1 AND day = 6 AND meal = 'dinner' AND kind = 'recipe'")
      .bind(addDays(weekId, -7))
      .first<{ recipe_id: string }>(),
  ])
  const prevDinnerId = prev?.recipe_id ?? null
  const e = await effective(db, recipes)
  const { filled } = fillBreakfastLunch({
    dates,
    slots: w.planned,
    constraints: Object.fromEntries(w.days.map((d) => [d.date, d.constraints])),
    recipes,
    breakfasts: e.breakfasts,
    staples: e.staples,
    prevDinnerId,
    meals,
    make: input.make ? [input.make] : undefined,
    avoid,
    shuffle: input.shuffle ? crypto.randomUUID() : undefined,
  })
  if (filled.length) await db.batch(filled.map((s) => upsertSlotStatement(db, weekId, userId, s)))
  return { filled: filled.length, prevDinnerId, recipes }
}

guided.post('/weeks/:start/fill-breakfast-lunch', validJson(fillBreakfastLunchInputSchema), async (c) => {
  const parsed = weekIdSchema.safeParse(c.req.param('start'))
  if (!parsed.success) return c.json({ error: 'not found' } satisfies ErrorResponse, 404)
  const weekId = parsed.data
  const input = c.req.valid('json')
  if (input.make && !weekDates(weekId).includes(input.make)) return c.json({ error: 'not found' } satisfies ErrorResponse, 404)

  const { filled, prevDinnerId, recipes } = await fillWeekBreakfastLunch(c.env, weekId, c.var.session!.userId, input)
  const week = await weekView(c.env, weekId)
  const dates = weekDates(weekId)
  const titles = new Map(recipes.map((r) => [r.id, r.title]))
  const leftoversFrom: Record<string, string> = {}
  dates.forEach((date, i) => {
    const lunch = week.slots.find((s) => s.date === date && s.meal === 'lunch')
    const title = lunch?.kind === 'leftovers' && titles.get(dinnerBefore(dates, i, week.slots, prevDinnerId) ?? '')
    if (title) leftoversFrom[date] = title
  })
  return c.json({ week, filled, leftoversFrom } satisfies FillBreakfastLunchResponse)
})

export { guided as guidedDinnersRoutes }
