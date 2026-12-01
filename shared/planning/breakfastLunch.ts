import type { Meal } from '../schema'
import { weekdayOf, type Constraint, type ISODate } from './calendar'
import { seeded, type PlannedSlot } from './engine'

export interface BLRecipe {
  id: string
  title: string
  tags: string[]
  totalMinutes: number | null
  servings: number | null
  timesPlanned?: number
  lastBreakfast?: ISODate | null
}

export interface BreakfastLists {
  weekday: string[]
  weekend: string[]
  outDays: number[] // 0 = Sunday
}

export const LEFTOVERS_TAG = 'makes-leftovers'
export const MAKE_AHEAD_TAG = 'make-ahead'
export const DEFAULT_STAPLE_TITLE = 'Turkey and Cheese with Veggies'
export const LIST_MAX = 20

export const makesLeftovers = (r: BLRecipe | undefined): boolean =>
  !!r && (r.tags.includes(LEFTOVERS_TAG) || (r.servings ?? 0) >= 6)

export const isWeekend = (date: ISODate) => weekdayOf(date) % 6 === 0

const byUse = (a: BLRecipe, b: BLRecipe) => (b.timesPlanned ?? 0) - (a.timesPlanned ?? 0) || a.title.localeCompare(b.title)

export function defaultBreakfastLists(recipes: BLRecipe[]): BreakfastLists {
  const breakfasts = recipes.filter((r) => r.tags.includes('breakfast')).sort((a, b) => a.title.localeCompare(b.title))
  const quick = (r: BLRecipe) => !r.tags.includes('weekend') && (r.tags.includes('fast') || r.tags.includes(MAKE_AHEAD_TAG))
  return {
    weekday: breakfasts.filter(quick).map((r) => r.id),
    weekend: breakfasts.filter((r) => !quick(r)).map((r) => r.id),
    outDays: [],
  }
}

export function defaultStaples(recipes: BLRecipe[]): string[] {
  const turkey = recipes.find((r) => r.title.toLowerCase() === DEFAULT_STAPLE_TITLE.toLowerCase())
  if (turkey) return [turkey.id]
  const lunch = recipes.filter((r) => r.tags.includes('lunch')).sort(byUse)[0]
  return lunch ? [lunch.id] : []
}

/** The dinner whose leftovers a lunch on `dates[i]` would eat: the day before's
 *  dinner recipe (for the first day, `prevDinnerId` from the week before). */
export function dinnerBefore(dates: ISODate[], i: number, slots: PlannedSlot[], prevDinnerId: string | null): string | null {
  if (i === 0) return prevDinnerId
  const s = slots.find((x) => x.date === dates[i - 1] && x.meal === 'dinner')
  return s?.kind === 'recipe' ? s.recipeId : null
}

export function rankBreakfasts(args: {
  list: string[]
  recipes: Map<string, BLRecipe>
  used: Map<string, number[]>
  avoid?: Set<string>
  shuffle?: string
}): string[] {
  const { used, avoid, shuffle } = args
  const list = args.list.filter((id) => args.recipes.has(id))
  const last = (id: string) => args.recipes.get(id)?.lastBreakfast ?? ''
  const times = (id: string) => used.get(id)?.length ?? 0
  const lastUse = (id: string) => Math.max(-1, ...(used.get(id) ?? []))
  return list
    .map((id, i) => ({ id, i }))
    .sort(
      (a, b) =>
        times(a.id) - times(b.id) ||
        lastUse(a.id) - lastUse(b.id) ||
        Number(!!avoid?.has(a.id)) - Number(!!avoid?.has(b.id)) ||
        (shuffle ? seeded(`${shuffle}|${a.id}`) - seeded(`${shuffle}|${b.id}`) : last(a.id).localeCompare(last(b.id))) ||
        a.i - b.i,
    )
    .map((x) => x.id)
}

export function fillBreakfastLunch(args: {
  dates: ISODate[] // the week's 7 days, in order
  slots: PlannedSlot[] // what's planned now (empty slots may be absent)
  constraints: Record<ISODate, Constraint[]>
  recipes: BLRecipe[]
  breakfasts: BreakfastLists
  staples: string[]
  prevDinnerId: string | null // last Saturday's dinner, for Sunday lunch
  meals?: Meal[]
  make?: ISODate[]
  avoid?: string[]
  shuffle?: string
}): { filled: PlannedSlot[] } {
  const { dates, slots, constraints, breakfasts } = args
  const meals = args.meals ?? ['breakfast', 'lunch']
  const byId = new Map(args.recipes.map((r) => [r.id, r]))
  const staples = args.staples.filter((id) => byId.has(id))
  const avoid = new Set(args.avoid ?? [])
  const filled: PlannedSlot[] = []
  let staple = 0

  const slotAt = (date: ISODate, meal: Meal) => slots.find((x) => x.date === date && x.meal === meal)
  const isEmpty = (date: ISODate, meal: Meal) => {
    const s = slotAt(date, meal)
    return !s || (!s.locked && s.kind === 'recipe' && s.recipeId === null)
  }
  const has = (date: ISODate, meal: Meal, kind: Constraint['kind']) =>
    (constraints[date] ?? []).some((c) => c.kind === kind && c.meals.includes(meal))
  const put = (date: ISODate, meal: Meal, kind: PlannedSlot['kind'], recipeId: string | null = null) =>
    filled.push({ date, meal, kind, recipeId, locked: false, source: 'auto' })

  const used = new Map<string, number[]>()
  const markUsed = (id: string, day: number) => used.set(id, [...(used.get(id) ?? []), day])
  for (const s of slots) if (s.meal === 'breakfast' && s.kind === 'recipe' && s.recipeId) markUsed(s.recipeId, dates.indexOf(s.date))

  dates.forEach((date, k) => {
    if (meals.includes('breakfast') && isEmpty(date, 'breakfast')) {
      const out = has(date, 'breakfast', 'eat_out') || breakfasts.outDays.includes(weekdayOf(date))
      if (out && !args.make?.includes(date)) put(date, 'breakfast', 'eat_out')
      else {
        const weekendList = isWeekend(date) && !has(date, 'breakfast', 'grab_and_go')
        const list = weekendList && breakfasts.weekend.length ? breakfasts.weekend : breakfasts.weekday.length ? breakfasts.weekday : breakfasts.weekend
        const pick = rankBreakfasts({ list, recipes: byId, used, avoid, shuffle: args.shuffle })[0]
        if (pick) {
          markUsed(pick, k)
          put(date, 'breakfast', 'recipe', pick)
        }
      }
    }
    if (meals.includes('lunch') && isEmpty(date, 'lunch')) {
      if (has(date, 'lunch', 'eat_out')) put(date, 'lunch', 'eat_out')
      else if (makesLeftovers(byId.get(dinnerBefore(dates, k, slots, args.prevDinnerId) ?? ''))) put(date, 'lunch', 'leftovers')
      else if (staples.length) put(date, 'lunch', 'recipe', staples[staple++ % staples.length]!)
    }
  })

  return { filled }
}
