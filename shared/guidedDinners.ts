import { z } from 'zod'

import { LIST_MAX } from './planning/breakfastLunch'
import { weekViewSchema } from './planningApi'
import { isoDateSchema } from './schema'

export const recipeRefSchema = z.object({ id: z.string(), title: z.string(), icon: z.string().nullable() })
export type RecipeRef = z.infer<typeof recipeRefSchema>

export const breakfastOptionSchema = recipeRefSchema.extend({
  minutes: z.number().int().nullable(),
  makeAhead: z.boolean(),
  lastHad: isoDateSchema.nullable(),
})
export type BreakfastOption = z.infer<typeof breakfastOptionSchema>

const weekdaySchema = z.number().int().min(0).max(6)

// GET /api/settings/breakfast-lunch. When nothing is saved, the lists are the
// defaults and the matching flag is true.
export const breakfastLunchSettingsSchema = z.object({
  weekdayBreakfasts: z.array(breakfastOptionSchema),
  weekendBreakfasts: z.array(breakfastOptionSchema),
  outDays: z.array(weekdaySchema),
  breakfastsAreDefault: z.boolean(),
  lunchStaples: z.array(recipeRefSchema),
  staplesIsDefault: z.boolean(),
})
export type BreakfastLunchSettings = z.infer<typeof breakfastLunchSettingsSchema>

// PUT /api/settings/breakfast-lunch. Recipe ids; empty staples means "use the default".
export const breakfastLunchInputSchema = z.object({
  weekdayBreakfasts: z.array(z.string().min(1)).max(LIST_MAX),
  weekendBreakfasts: z.array(z.string().min(1)).max(LIST_MAX),
  outDays: z.array(weekdaySchema).max(7),
  lunchStaples: z.array(z.string().min(1)).max(LIST_MAX),
})
export type BreakfastLunchInput = z.infer<typeof breakfastLunchInputSchema>

// POST /api/settings/breakfast-lunch/add: one recipe onto the weekday list, or
// the weekend list when it's tagged "weekend".
export const addBreakfastInputSchema = z.object({ recipeId: z.string().min(1) })

// GET /api/weeks/:start/breakfast-options. `lastHad` counts weeks before this one.
export const breakfastOptionsSchema = z.object({
  weekday: z.array(breakfastOptionSchema),
  weekend: z.array(breakfastOptionSchema),
})
export type BreakfastOptions = z.infer<typeof breakfastOptionsSchema>

// POST /api/weeks/:start/fill-breakfast-lunch.
// {} fills the empty breakfasts and lunches. refill first clears the unlocked
// auto-filled ones. shuffle re-picks the unlocked auto-filled breakfasts in a
// new order. make puts a recipe on that morning, even a usually-out one.
export const fillBreakfastLunchInputSchema = z.object({
  refill: z.boolean().optional(),
  shuffle: z.boolean().optional(),
  make: isoDateSchema.optional(),
})
export type FillBreakfastLunchInput = z.infer<typeof fillBreakfastLunchInputSchema>

export const fillBreakfastLunchResponseSchema = z.object({
  week: weekViewSchema,
  filled: z.number().int(),
  // Lunch date → the dinner title its leftovers come from (leftovers lunches only).
  leftoversFrom: z.record(isoDateSchema, z.string()),
})
export type FillBreakfastLunchResponse = z.infer<typeof fillBreakfastLunchResponseSchema>
