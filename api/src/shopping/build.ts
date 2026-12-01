import { roundUpAmount } from '../../../shared/household/servings'
import { normalizeIngredientName } from '../../../shared/normalize'
import { aggregate, formatAmount, itemKey, type AggregatedItem, type AggregateSlot } from '../../../shared/shopping/aggregate'
import { sortItems } from '../../../shared/shopping/sort'
import { weekServings } from '../household/db'
import { listChoices, weekInputSignature } from './choices'
import type { ItemRow, ListRow } from './db'
import { estimateWeekPrices } from './prices'

// (Re)builds a week's shopping list(s) from its plan_slots. Planning's
// "finish week" calls this too.
//
// Regenerating keeps what people did on the list: an item that is still
// needed keeps its id, check mark and manual order; manual items and
// staples are never touched (except to move onto a surviving list); generated
// items no recipe needs any more are deleted unless they're in the cart.
//
// A week has one list. A week left with two trips from before the store
// split is folded into one. waitUntil, when given, runs price estimates for the list without making
// the caller wait on them.

interface SlotRow {
  slot_id: number
  day: number
  recipe_id: string
  ingredient_id: number | null
  ingredient_name: string | null
  raw_text: string
  quantity: number | null
  unit: string | null
  section: string | null
  perishable: number
}

interface PlannedRecipe {
  recipeId: string
  title: string
  day: number
}

export interface ListChange {
  cameOff: Array<{ recipeId: string; title: string; day: number }>
  left: string[]
}

function mergeListChange(before: ListChange | null, next: ListChange): ListChange {
  if (!before) return next
  return { cameOff: [...before.cameOff, ...next.cameOff], left: [...new Set([...before.left, ...next.left])] }
}

export async function buildListForWeek(
  env: Pick<Env, 'DB' | 'ANTHROPIC_API_KEY'>,
  weekId: string,
  opts: { waitUntil?: (p: Promise<unknown>) => void } = {},
  now = Date.now(),
): Promise<void> {
  const db = env.DB
  await db
    .prepare('INSERT INTO weeks (id, created_at, updated_at) VALUES (?1, ?2, ?2) ON CONFLICT(id) DO NOTHING')
    .bind(weekId, now)
    .run()

  const [slotRes, listRes, itemRes, storeRes, plannedRes, changeRes] = await db.batch([
    db
      .prepare(
        `SELECT ps.id AS slot_id, ps.day, ps.recipe_id, ri.ingredient_id, i.name AS ingredient_name, ri.raw_text, ri.quantity, ri.unit,
                i.section, coalesce(i.perishable, 0) AS perishable
         FROM plan_slots ps
         JOIN recipes r ON r.id = ps.recipe_id
         JOIN recipe_ingredients ri ON ri.recipe_id = ps.recipe_id
         LEFT JOIN ingredients i ON i.id = ri.ingredient_id
         WHERE ps.week_id = ?1 AND ps.kind = 'recipe'
         ORDER BY ps.day, CASE ps.meal WHEN 'breakfast' THEN 0 WHEN 'lunch' THEN 1 ELSE 2 END, ri.position`,
      )
      .bind(weekId),
    db.prepare('SELECT * FROM shopping_lists WHERE week_id = ?1 ORDER BY id').bind(weekId),
    db
      .prepare('SELECT si.* FROM shopping_items si JOIN shopping_lists l ON l.id = si.list_id WHERE l.week_id = ?1 ORDER BY si.id')
      .bind(weekId),
    db.prepare('SELECT id, section_order FROM stores ORDER BY is_default DESC, id'),
    db
      .prepare(
        `SELECT DISTINCT ps.recipe_id AS recipeId, r.title, ps.day FROM plan_slots ps JOIN recipes r ON r.id = ps.recipe_id
         WHERE ps.week_id = ?1 AND ps.kind = 'recipe' ORDER BY ps.day`,
      )
      .bind(weekId),
    db.prepare('SELECT list_change FROM weeks WHERE id = ?1').bind(weekId),
  ])
  const rows = slotRes.results as SlotRow[]
  const existingLists = listRes.results as ListRow[]
  const existingItems = itemRes.results as ItemRow[]
  const stores = storeRes.results as Array<{ id: number; section_order: string }>
  const planned = plannedRes.results as PlannedRecipe[]
  const builtFrom = existingLists[0]?.built_from ? (JSON.parse(existingLists[0].built_from) as PlannedRecipe[]) : null
  const stillPlanned = new Set(planned.map((p) => p.recipeId))
  const cameOff = (builtFrom ?? []).filter((p) => !stillPlanned.has(p.recipeId))
  // Each recipe scales to the servings planned, leftovers included, up or
  // down (shared/household/servings.ts).
  const servings = await weekServings(db, weekId)
  const choices = await listChoices(db, weekId)
  const signature = await weekInputSignature(db, weekId)

  // 1. Aggregate the plan, then round each amount up to something you can
  //    buy (3 bagels, not 2.75).
  const slots = new Map<number, AggregateSlot>()
  for (const r of rows) {
    const scale = servings.get(r.slot_id)?.factor ?? 1
    let slot = slots.get(r.slot_id)
    if (!slot) {
      slots.set(r.slot_id, (slot = { day: r.day, recipeId: r.recipe_id, scale, ingredients: [] }))
    }
    const name = r.ingredient_name ?? normalizeIngredientName(r.raw_text)
    const choice = choices.get(itemKey(r.ingredient_id, name))
    if (choice?.choice === 'skip') continue
    slot.ingredients.push(
      choice?.choice === 'swap' && choice.swapName
        ? {
            ingredientId: choice.swapIngredientId,
            name: choice.swapName,
            quantity: r.quantity,
            unit: r.unit,
            section: choice.swapSection,
            perishable: choice.swapPerishable,
            replaces: name,
          }
        : {
            ingredientId: r.ingredient_id,
            name,
            quantity: r.quantity,
            unit: r.unit,
            section: r.section,
            perishable: r.perishable === 1,
          },
    )
  }
  const items = aggregate([...slots.values()]).map((it) => ({
    ...it,
    parts: it.parts.map((p) => ({ ...p, quantity: roundUpAmount(p.quantity, p.unit) })),
  }))

  // 2. Make sure the week's list exists. Any other list is a trip from
  //    before the store split: its items move onto this one.
  const kept = existingLists.find((l) => l.trip === null) ?? existingLists[0]
  const spare = existingLists.filter((l) => l !== kept)
  const sectionOrder = (storeId: number) =>
    JSON.parse(stores.find((s) => s.id === storeId)?.section_order ?? '[]') as string[]
  let list: { id: number; storeId: number; sectionOrder: string[] }
  if (kept) {
    if (kept.trip !== null) await db.prepare('UPDATE shopping_lists SET trip = NULL WHERE id = ?1').bind(kept.id).run()
    list = { id: kept.id, storeId: kept.store_id, sectionOrder: sectionOrder(kept.store_id) }
  } else {
    const id = await db
      .prepare(`INSERT INTO shopping_lists (week_id, trip, store_id, created_at) VALUES (?1, NULL, ?2, ?3) RETURNING id`)
      .bind(weekId, stores[0].id, now)
      .first<number>('id')
    list = { id: id!, storeId: stores[0].id, sectionOrder: sectionOrder(stores[0].id) }
  }

  // 3. Match generated items to existing ones by ingredient (or name).
  const stmts: D1PreparedStatement[] = []
  const generated = new Map<string, ItemRow>()
  for (const it of existingItems) {
    if (it.source !== 'generated') continue
    const key = itemKey(it.ingredient_id, it.name)
    if (generated.has(key)) stmts.push(db.prepare('DELETE FROM shopping_items WHERE id = ?1').bind(it.id))
    else generated.set(key, it)
  }

  // Ranks continue after the highest rank already on the list.
  let maxRank = -1
  const bumpRank = (rank: number | null) => rank != null && (maxRank = Math.max(maxRank, rank))

  // Manual items and staples stay, moved onto the list if theirs is going.
  for (const it of existingItems) {
    if (it.source === 'generated') continue
    if (it.list_id !== list.id) stmts.push(db.prepare('UPDATE shopping_items SET list_id = ?2 WHERE id = ?1').bind(it.id, list.id))
    bumpRank(it.manual_rank)
  }

  const fresh: AggregatedItem[] = []
  for (const item of items) {
    const old = generated.get(item.key)
    const single = item.parts.length === 1 ? item.parts[0] : null
    const values = [
      list.id,
      item.ingredientId,
      item.name,
      single?.quantity ?? null,
      single?.unit ?? null,
      formatAmount(item.parts),
      item.section,
      JSON.stringify(item.recipeIds),
      JSON.stringify(item.replaces),
    ] as const
    if (old) {
      generated.delete(item.key)
      bumpRank(old.manual_rank)
      stmts.push(
        db
          .prepare(
            `UPDATE shopping_items SET list_id = ?2, ingredient_id = ?3, name = ?4, quantity = ?5, unit = ?6,
               amount_text = ?7, section = ?8, recipe_ids = ?9, replaces = ?10 WHERE id = ?1`,
          )
          .bind(old.id, ...values),
      )
    } else {
      fresh.push(item)
    }
  }

  // New items get manual ranks in aisle order, after everything kept.
  const sorted = sortItems(
    fresh.map((f) => ({ ...f, manualRank: null, checked: false, f })),
    'aisle',
    list,
  ).flatMap((g) => g.items)
  let rank = maxRank + 1
  for (const { f: it } of sorted) {
    const single = it.parts.length === 1 ? it.parts[0] : null
    stmts.push(
      db
        .prepare(
          `INSERT INTO shopping_items
             (list_id, ingredient_id, name, quantity, unit, amount_text, section, recipe_ids, replaces, source, manual_rank, created_at)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, 'generated', ?10, ?11)`,
        )
        .bind(
          list.id,
          it.ingredientId,
          it.name,
          single?.quantity ?? null,
          single?.unit ?? null,
          formatAmount(it.parts),
          it.section,
          JSON.stringify(it.recipeIds),
          JSON.stringify(it.replaces),
          rank++,
          now,
        ),
    )
  }

  // 4. Generated items no recipe needs any more, unless already in the cart,
  //    and lists no longer used.
  const left: string[] = []
  const offIds = new Set(cameOff.map((p) => p.recipeId))
  for (const old of generated.values()) {
    if (old.checked_at != null) {
      if (old.list_id !== list.id) stmts.push(db.prepare('UPDATE shopping_items SET list_id = ?2 WHERE id = ?1').bind(old.id, list.id))
      continue
    }
    stmts.push(db.prepare('DELETE FROM shopping_items WHERE id = ?1').bind(old.id))
    if ((JSON.parse(old.recipe_ids) as string[]).some((id) => offIds.has(id))) left.push(old.name)
  }
  for (const l of spare) stmts.push(db.prepare('DELETE FROM shopping_lists WHERE id = ?1').bind(l.id))
  stmts.push(
    db
      .prepare('UPDATE shopping_lists SET generated_at = ?2, input_signature = ?3, built_from = ?4 WHERE id = ?1')
      .bind(list.id, now, signature, JSON.stringify(planned)),
  )
  if (cameOff.length) {
    const before = (changeRes.results[0] as { list_change: string | null } | undefined)?.list_change
    const change = mergeListChange(before ? (JSON.parse(before) as ListChange) : null, {
      cameOff: cameOff.map((p) => ({ recipeId: p.recipeId, title: p.title, day: p.day })),
      left,
    })
    stmts.push(db.prepare('UPDATE weeks SET list_change = ?2 WHERE id = ?1').bind(weekId, JSON.stringify(change)))
  }
  await db.batch(stmts)

  // 5. Price estimates for anything new, after the response (see prices.ts).
  opts.waitUntil?.(estimateWeekPrices(env, weekId))
}
