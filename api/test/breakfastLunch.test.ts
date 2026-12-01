import { describe, expect, it } from 'vitest'

import {
  defaultBreakfastLists,
  defaultStaples,
  fillBreakfastLunch,
  type BLRecipe,
  type BreakfastLists,
} from '../../shared/planning/breakfastLunch'
import type { Constraint } from '../../shared/planning/calendar'
import type { PlannedSlot } from '../../shared/planning/engine'

const DATES = ['2026-11-22', '2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27', '2026-11-28']
const r = (id: string, tags: string[], over: Partial<BLRecipe> = {}): BLRecipe => ({
  id,
  title: id,
  tags,
  totalMinutes: 15,
  servings: 4,
  ...over,
})
const RECIPES = [
  r('oats', ['breakfast', 'make-ahead'], { totalMinutes: 5 }),
  r('yogurt', ['breakfast', 'fast'], { lastBreakfast: '2026-11-10' }),
  r('toast', ['breakfast', 'fast'], { lastBreakfast: '2026-11-03' }),
  r('eggs', ['breakfast', 'fast'], { lastBreakfast: '2026-11-17' }),
  r('pancakes', ['breakfast', 'weekend'], { totalMinutes: 30, lastBreakfast: '2026-11-15' }),
  r('gravy', ['breakfast'], { totalMinutes: 30 }),
  r('turkey', ['lunch']),
  r('soup', ['lunch']),
  r('chili', ['dinner', 'makes-leftovers']),
  r('lasagna', ['dinner'], { servings: 8 }),
  r('steak', ['dinner'], { servings: 2 }),
]
const LISTS: BreakfastLists = { weekday: ['oats', 'yogurt', 'toast', 'eggs'], weekend: ['pancakes', 'gravy'], outDays: [] }
const dinner = (date: string, recipeId: string): PlannedSlot => ({ date, meal: 'dinner', kind: 'recipe', recipeId, locked: false, source: 'manual' })
const grab: Constraint = { kind: 'grab_and_go', meals: ['breakfast'], reason: 'Dentist 7:15 → grab-and-go breakfast' }

const fill = (over: Partial<Parameters<typeof fillBreakfastLunch>[0]> = {}) => {
  const out = fillBreakfastLunch({
    dates: DATES,
    slots: [],
    constraints: {},
    recipes: RECIPES,
    breakfasts: LISTS,
    staples: ['turkey', 'soup'],
    prevDinnerId: null,
    ...over,
  })
  const at = (meal: string) => DATES.map((d) => {
    const s = out.filled.find((x) => x.date === d && x.meal === meal)
    return s ? (s.recipeId ?? s.kind) : '-'
  })
  return { breakfast: at('breakfast'), lunch: at('lunch'), filled: out.filled }
}
const breakfast = (date: string, recipeId: string, source: PlannedSlot['source'] = 'manual'): PlannedSlot =>
  ({ date, meal: 'breakfast', kind: 'recipe', recipeId, locked: false, source })

describe('fillBreakfastLunch', () => {
  it.each([
    ['weekdays from the weekday list, weekends from the weekend list, longest ago first, no repeats', {},
      ['gravy', 'oats', 'toast', 'yogurt', 'eggs', 'oats', 'pancakes']],
    ['a usually-out morning is eat out', { breakfasts: { ...LISTS, outDays: [3] } },
      ['gravy', 'oats', 'toast', 'eat_out', 'yogurt', 'eggs', 'pancakes']],
    ['a calendar eat-out is eat out', { constraints: { '2026-11-24': [{ kind: 'eat_out', meals: ['breakfast'], reason: 'Brunch' }] } },
      ['gravy', 'oats', 'eat_out', 'toast', 'yogurt', 'eggs', 'pancakes']],
    ['a morning to make gets a recipe on a usually-out day', { breakfasts: { ...LISTS, outDays: [3] }, make: ['2026-11-25'] },
      ['gravy', 'oats', 'toast', 'yogurt', 'eggs', 'oats', 'pancakes']],
    ['a grab-and-go weekend morning takes a weekday breakfast', { constraints: { '2026-11-22': [grab] } },
      ['oats', 'toast', 'yogurt', 'eggs', 'oats', 'toast', 'gravy']],
    ['an empty weekend list falls back to the weekday list', { breakfasts: { ...LISTS, weekend: [] } },
      ['oats', 'toast', 'yogurt', 'eggs', 'oats', 'toast', 'yogurt']],
    ['empty lists leave breakfasts empty', { breakfasts: { weekday: [], weekend: [], outDays: [] } }, ['-', '-', '-', '-', '-', '-', '-']],
    ['a breakfast already on the week is not picked again', { slots: [breakfast('2026-11-22', 'oats')] },
      ['-', 'toast', 'yogurt', 'eggs', 'oats', 'toast', 'gravy']],
    ['avoid puts a breakfast after the others', { avoid: ['oats', 'gravy'] },
      ['pancakes', 'toast', 'yogurt', 'eggs', 'oats', 'toast', 'gravy']],
  ] as const)('breakfast: %s', (_n, over, expected) => {
    expect(fill(over as never).breakfast).toEqual(expected)
  })

  it('shuffle orders the list by its seed, and keeps no-repeats', () => {
    const a = fill({ shuffle: 'a' }).breakfast
    const weekdays = a.slice(1, 5)
    expect(new Set(weekdays).size).toBe(4)
    expect(fill({ shuffle: 'a' }).breakfast).toEqual(a)
    const seeds = ['b', 'c', 'd', 'e', 'f'].map((seed) => fill({ shuffle: seed }).breakfast.join())
    expect(new Set([a.join(), ...seeds]).size).toBeGreaterThan(1)
  })

  it('meals limits what it fills', () => {
    const out = fill({ meals: ['breakfast'] })
    expect(out.lunch).toEqual(['-', '-', '-', '-', '-', '-', '-'])
    expect(out.breakfast[1]).toBe('oats')
  })

  it.each([
    ['staples cycle when no dinner makes leftovers', {}, ['turkey', 'soup', 'turkey', 'soup', 'turkey', 'soup', 'turkey']],
    ['leftovers the day after a makes-leftovers or 6+ serving dinner (and last Saturday\'s)',
      { slots: [dinner('2026-11-22', 'chili'), dinner('2026-11-23', 'steak'), dinner('2026-11-24', 'lasagna')], prevDinnerId: 'chili' },
      ['leftovers', 'leftovers', 'turkey', 'leftovers', 'soup', 'turkey', 'soup']],
    ['eat-out lunch from the calendar', { constraints: { '2026-11-23': [{ kind: 'eat_out', meals: ['lunch'], reason: 'Lunch out' }] } },
      ['turkey', 'eat_out', 'soup', 'turkey', 'soup', 'turkey', 'soup']],
  ] as const)('lunch: %s', (_n, over, lunch) => {
    expect(fill(over as never).lunch).toEqual(lunch)
  })

  it('never touches filled or locked slots', () => {
    const slots: PlannedSlot[] = [
      { date: '2026-11-22', meal: 'breakfast', kind: 'skip', recipeId: null, locked: false, source: 'manual' },
      { date: '2026-11-23', meal: 'lunch', kind: 'recipe', recipeId: null, locked: true, source: 'manual' },
      { date: '2026-11-24', meal: 'lunch', kind: 'recipe', recipeId: 'soup', locked: false, source: 'auto' },
    ]
    const out = fill({ slots })
    expect(out.breakfast[0]).toBe('-')
    expect(out.lunch.slice(0, 3)).toEqual(['turkey', '-', '-'])
    expect(out.filled.every((s) => s.source === 'auto' && !s.locked)).toBe(true)
  })

  it('defaults: the breakfast lists from tags, then the turkey staple or any lunch', () => {
    expect(defaultBreakfastLists(RECIPES)).toEqual({
      weekday: ['eggs', 'oats', 'toast', 'yogurt'],
      weekend: ['gravy', 'pancakes'],
      outDays: [],
    })
    const counted = RECIPES.map((x, i) => ({ ...x, timesPlanned: i }))
    expect(defaultStaples(counted)).toEqual(['soup'])
    expect(defaultStaples([...counted, r('t', ['lunch'], { title: 'Turkey and Cheese with Veggies' })])).toEqual(['t'])
  })
})
