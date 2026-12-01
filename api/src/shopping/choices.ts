import type { GroceryChoice, GroceryChoicesInput, GroceryReview, GroceryRow } from '../../../shared/groceryReview'
import { roundUpAmount } from '../../../shared/household/servings'
import { cleanText, normalizeIngredientName, parseIngredientLine } from '../../../shared/normalize'
import { haveEnough, isPantryBasic, type PantryState } from '../../../shared/pantry'
import { weekDates } from '../../../shared/planningApi'
import { MEALS, type Meal } from '../../../shared/schema'
import { aggregate, formatAmount, itemKey } from '../../../shared/shopping/aggregate'
import { weekServings } from '../household/db'
import type { ListChange } from './build'

export interface StoredChoice {
  choice: GroceryChoice
  swapName: string | null
  swapIngredientId: number | null
  swapSection: string | null
  swapPerishable: boolean
}

export async function listChoices(db: D1Database, weekId: string): Promise<Map<string, StoredChoice>> {
  const { results } = await db
    .prepare(
      `SELECT c.item_key, c.choice, c.swap_name, i.id AS swap_ingredient_id, i.section, coalesce(i.perishable, 0) AS perishable
       FROM grocery_choices c
       LEFT JOIN ingredients i ON i.id = coalesce(c.swap_ingredient_id, (
         SELECT x.id FROM ingredients x WHERE x.name = c.swap_name
         UNION ALL
         SELECT x.id FROM ingredients x, json_each(x.aliases) a WHERE a.value = c.swap_name
         LIMIT 1))
       WHERE c.week_id = ?1`,
    )
    .bind(weekId)
    .all<{
      item_key: string
      choice: GroceryChoice
      swap_name: string | null
      swap_ingredient_id: number | null
      section: string | null
      perishable: number
    }>()
  return new Map(
    results.map((r) => [
      r.item_key,
      {
        choice: r.choice,
        swapName: r.swap_name,
        swapIngredientId: r.swap_ingredient_id,
        swapSection: r.section,
        swapPerishable: r.perishable === 1,
      },
    ]),
  )
}

// Everything a week's list is built from, as one string. A list whose saved
// signature differs is stale and gets rebuilt when it's read.
export async function weekInputSignature(db: D1Database, weekId: string): Promise<string> {
  const row = await db
    .prepare(
      `SELECT
         (SELECT coalesce(group_concat(x, '|'), '') FROM (
            SELECT ps.id || ':' || ps.day || ':' || ps.meal || ':' || ps.kind || ':' || coalesce(ps.recipe_id, '') || ':' ||
                   coalesce(ps.servings, '') || ':' || coalesce(r.updated_at, '') || ':' || coalesce(r.servings, '') AS x
            FROM plan_slots ps LEFT JOIN recipes r ON r.id = ps.recipe_id
            WHERE ps.week_id = ?1 ORDER BY ps.id)) AS slots,
         (SELECT coalesce(group_concat(x, '|'), '') FROM (
            SELECT c.item_key || ':' || c.choice || ':' || coalesce(c.swap_name, '') AS x
            FROM grocery_choices c WHERE c.week_id = ?1 ORDER BY c.item_key)) AS choices`,
    )
    .bind(weekId)
    .first<{ slots: string; choices: string }>()
  return `${row?.slots ?? ''}#${row?.choices ?? ''}`
}

interface LineRow {
  slot_id: number
  day: number
  meal: Meal
  recipe_id: string
  title: string
  ingredient_id: number | null
  ingredient_name: string | null
  raw_text: string | null
  quantity: number | null
  unit: string | null
  section: string | null
  on_hand: number | null
  low: number | null
}

const mealOrder = (m: Meal) => MEALS.indexOf(m)

export async function groceryReview(db: D1Database, weekId: string): Promise<GroceryReview> {
  const [lineRes, typedRes, weekRow, listRow] = await db.batch([
    db
      .prepare(
        `SELECT ps.id AS slot_id, ps.day, ps.meal, ps.recipe_id, r.title, ri.ingredient_id, i.name AS ingredient_name, ri.raw_text,
                ri.quantity, ri.unit, i.section, p.on_hand, p.low
         FROM plan_slots ps
         JOIN recipes r ON r.id = ps.recipe_id
         LEFT JOIN recipe_ingredients ri ON ri.recipe_id = ps.recipe_id
         LEFT JOIN ingredients i ON i.id = ri.ingredient_id
         LEFT JOIN pantry p ON p.ingredient_id = ri.ingredient_id
         WHERE ps.week_id = ?1 AND ps.kind = 'recipe'
         ORDER BY ps.day, ps.id, ri.position`,
      )
      .bind(weekId),
    db
      .prepare(`SELECT day, meal, coalesce(free_text, link_url) AS title FROM plan_slots WHERE week_id = ?1 AND kind = 'custom' ORDER BY day`)
      .bind(weekId),
    db.prepare('SELECT status, list_change FROM weeks WHERE id = ?1').bind(weekId),
    db.prepare('SELECT count(*) AS n FROM shopping_lists WHERE week_id = ?1').bind(weekId),
  ])
  const lines = lineRes.results as LineRow[]
  const dates = weekDates(weekId)
  const servings = await weekServings(db, weekId)
  const choices = await listChoices(db, weekId)

  const rank = (x: { day: number; meal: Meal }) => [x.meal === 'dinner' ? 0 : 1, x.day, mealOrder(x.meal)]
  const before = (a: { day: number; meal: Meal }, b: { day: number; meal: Meal }) => {
    const [ra, rb] = [rank(a), rank(b)]
    const i = ra.findIndex((v, n) => v !== rb[n])
    return i >= 0 && ra[i]! < rb[i]!
  }
  const firstSeen = new Map<string, { day: number; meal: Meal; title: string }>()
  for (const l of lines) {
    const seen = firstSeen.get(l.recipe_id)
    if (!seen || before(l, seen)) firstSeen.set(l.recipe_id, { day: l.day, meal: l.meal, title: l.title })
  }
  const order = [...firstSeen.entries()].sort(([, a], [, b]) => (before(a, b) ? -1 : before(b, a) ? 1 : 0))

  const recipes: GroceryReview['recipes'] = []
  const nothingToReview: GroceryReview['nothingToReview'] = []
  for (const [recipeId, at] of order) {
    const mine = lines.filter((l) => l.recipe_id === recipeId && (l.ingredient_id !== null || l.raw_text !== null))
    if (!mine.length) {
      nothingToReview.push({ title: at.title, date: dates[at.day]!, meal: at.meal })
      continue
    }
    const bySlot = new Map<number, LineRow[]>()
    for (const l of mine) bySlot.set(l.slot_id, [...(bySlot.get(l.slot_id) ?? []), l])
    const meta = new Map<string, LineRow>()
    const items = aggregate(
      [...bySlot.entries()].map(([slotId, ls]) => ({
        day: ls[0]!.day,
        recipeId,
        scale: servings.get(slotId)?.factor ?? 1,
        ingredients: ls.map((l) => {
          const name = l.ingredient_name ?? normalizeIngredientName(l.raw_text ?? '')
          meta.set(itemKey(l.ingredient_id, name), l)
          return { ingredientId: l.ingredient_id, name, quantity: l.quantity, unit: l.unit, section: l.section, perishable: false }
        }),
      })),
    )
    const rows: GroceryRow[] = items.map((it) => {
      const l = meta.get(it.key)!
      const state: PantryState | null = l.on_hand == null ? null : { onHand: l.on_hand === 1, low: l.low === 1 }
      const ingredient = { name: it.name, section: l.section }
      const basic = isPantryBasic(ingredient) && haveEnough(state, ingredient)
      const c = choices.get(it.key)
      return {
        key: it.key,
        ingredientId: it.ingredientId,
        name: it.name,
        amount: formatAmount(it.parts.map((p) => ({ ...p, quantity: roundUpAmount(p.quantity, p.unit) }))),
        basic,
        inPantry: !basic && haveEnough(state, ingredient),
        choice: c?.choice ?? null,
        swapName: c?.swapName ?? null,
      }
    })
    recipes.push({ recipeId, title: at.title, date: dates[at.day]!, meal: at.meal, rows })
  }
  for (const t of typedRes.results as Array<{ day: number; meal: Meal; title: string }>) {
    nothingToReview.push({ title: t.title, date: dates[t.day]!, meal: t.meal })
  }

  const week = weekRow.results[0] as { status: 'draft' | 'planned'; list_change: string | null } | undefined
  const change = week?.list_change ? (JSON.parse(week.list_change) as ListChange) : null
  const planned = new Set(lines.map((l) => l.recipe_id))
  const dinners = (change?.cameOff ?? []).filter((d) => !planned.has(d.recipeId)).map((d) => ({ title: d.title, date: dates[d.day]! }))

  return {
    weekId,
    status: week?.status ?? 'draft',
    cameOff: dinners.length ? { dinners, left: change!.left } : null,
    hasList: ((listRow.results[0] as { n: number }).n ?? 0) > 0,
    hasChoices: choices.size > 0,
    recipes,
    nothingToReview,
  }
}

const findIngredient = (db: D1Database, name: string) =>
  db
    .prepare(
      `SELECT id, name FROM ingredients WHERE name = ?1
       UNION ALL
       SELECT i.id, i.name FROM ingredients i, json_each(i.aliases) a WHERE a.value = ?1
       LIMIT 1`,
    )
    .bind(name)
    .first<{ id: number; name: string }>()

export async function setChoices(
  db: D1Database,
  weekId: string,
  input: GroceryChoicesInput['choices'],
  userId: string,
  now = Date.now(),
): Promise<void> {
  const stmts: D1PreparedStatement[] = [
    db.prepare('INSERT INTO weeks (id, created_at, updated_at) VALUES (?1, ?2, ?2) ON CONFLICT(id) DO NOTHING').bind(weekId, now),
  ]
  for (const c of input) {
    let swapName: string | null = null
    let swapId: number | null = null
    if (c.choice === 'swap' && c.swapName) {
      const name = parseIngredientLine(c.swapName).name || cleanText(c.swapName).toLowerCase()
      const found = await findIngredient(db, name)
      swapName = found?.name ?? name
      swapId = found?.id ?? null
    }
    stmts.push(
      db
        .prepare(
          `INSERT INTO grocery_choices (week_id, item_key, choice, swap_name, swap_ingredient_id, updated_at, updated_by)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)
           ON CONFLICT(week_id, item_key) DO UPDATE SET choice = ?3, swap_name = ?4, swap_ingredient_id = ?5, updated_at = ?6, updated_by = ?7`,
        )
        .bind(weekId, c.key, c.choice, swapName, swapId, now, userId),
    )
  }
  await db.batch(stmts)
}

export async function skippedThisWeek(db: D1Database, weekId: string): Promise<string[]> {
  const choices = await listChoices(db, weekId)
  if (![...choices.values()].some((c) => c.choice === 'skip')) return []
  const { results } = await db
    .prepare(
      `SELECT DISTINCT ri.ingredient_id, i.name, ri.raw_text FROM plan_slots ps
       JOIN recipe_ingredients ri ON ri.recipe_id = ps.recipe_id
       LEFT JOIN ingredients i ON i.id = ri.ingredient_id
       WHERE ps.week_id = ?1 AND ps.kind = 'recipe'`,
    )
    .bind(weekId)
    .all<{ ingredient_id: number | null; name: string | null; raw_text: string }>()
  const names = new Set<string>()
  for (const r of results) {
    const name = r.name ?? normalizeIngredientName(r.raw_text)
    if (choices.get(itemKey(r.ingredient_id, name))?.choice === 'skip') names.add(name)
  }
  return [...names].sort()
}

export async function clearListChange(db: D1Database, weekId: string): Promise<void> {
  await db.prepare('UPDATE weeks SET list_change = NULL WHERE id = ?1').bind(weekId).run()
}
