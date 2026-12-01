import { z } from 'zod'

import { isoDateSchema, mealSchema } from './schema'

export const GROCERY_CHOICES = ['get', 'have', 'skip', 'swap'] as const
export const groceryChoiceSchema = z.enum(GROCERY_CHOICES)
export type GroceryChoice = z.infer<typeof groceryChoiceSchema>

export const groceryRowSchema = z.object({
  key: z.string(),
  ingredientId: z.number().int().nullable(),
  name: z.string(),
  amount: z.string().nullable(),
  basic: z.boolean(),
  inPantry: z.boolean(),
  choice: groceryChoiceSchema.nullable(),
  swapName: z.string().nullable(),
})
export type GroceryRow = z.infer<typeof groceryRowSchema>

export const groceryRecipeSchema = z.object({
  recipeId: z.string(),
  title: z.string(),
  date: isoDateSchema,
  meal: mealSchema,
  rows: z.array(groceryRowSchema),
})
export type GroceryRecipe = z.infer<typeof groceryRecipeSchema>

export const groceryReviewSchema = z.object({
  weekId: isoDateSchema,
  status: z.enum(['draft', 'planned']),
  hasList: z.boolean(),
  hasChoices: z.boolean(),
  recipes: z.array(groceryRecipeSchema),
  nothingToReview: z.array(z.object({ title: z.string(), date: isoDateSchema, meal: mealSchema })),
  cameOff: z
    .object({ dinners: z.array(z.object({ title: z.string(), date: isoDateSchema })), left: z.array(z.string()) })
    .nullable(),
})
export type GroceryReview = z.infer<typeof groceryReviewSchema>

export const groceryChoicesInputSchema = z.object({
  choices: z
    .array(
      z
        .object({
          key: z.string().min(3).max(200),
          choice: groceryChoiceSchema,
          swapName: z.string().trim().min(1).max(100).optional(),
        })
        .refine((c) => (c.choice === 'swap') === (c.swapName !== undefined), {
          message: 'swapName goes with swap, and only with swap',
        }),
    )
    .min(1)
    .max(200),
})
export type GroceryChoicesInput = z.infer<typeof groceryChoicesInputSchema>

export const needsAnswer = (row: GroceryRow) => !row.basic && row.choice === null

export const startingChoice = (row: GroceryRow): GroceryChoice =>
  row.choice ?? (row.basic || row.inPantry ? 'have' : 'get')

export const recipeDone = (recipe: GroceryRecipe) => !recipe.rows.some(needsAnswer)

export function reviewProgress(review: GroceryReview) {
  const done = review.recipes.filter(recipeDone).length
  const undecided = review.recipes.reduce((n, r) => n + r.rows.filter(needsAnswer).length, 0)
  return { done, total: review.recipes.length, undecided, finished: undecided === 0 }
}

export interface RecipeRef {
  recipeId: string
  title: string
  date: string
}

const refOf = (r: GroceryRecipe): RecipeRef => ({ recipeId: r.recipeId, title: r.title, date: r.date })

export function otherRecipesWith(review: GroceryReview, key: string, recipeId: string): RecipeRef[] {
  return review.recipes.filter((r) => r.recipeId !== recipeId && r.rows.some((x) => x.key === key)).map(refOf)
}

export function decidedEarlierIn(review: GroceryReview, key: string, recipeId: string): RecipeRef | null {
  const at = review.recipes.findIndex((r) => r.recipeId === recipeId)
  const earlier = review.recipes.slice(0, Math.max(0, at)).find((r) => r.rows.some((x) => x.key === key && !x.basic))
  return earlier ? refOf(earlier) : null
}
