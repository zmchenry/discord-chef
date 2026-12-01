import {
  decidedEarlierIn,
  needsAnswer,
  otherRecipesWith,
  recipeDone,
  reviewProgress,
  startingChoice,
  type GroceryChoice,
  type GroceryReview,
  type GroceryRow,
  type RecipeRef,
} from "../../../../shared/groceryReview";
import { displayIngredientName } from "../../../../shared/normalize";
import { WEEKDAY_LONG, WEEKDAY_SHORT, weekdayOf, type WeekView } from "../../../../shared/planningApi";
import { primaryFor } from "../planning/primary";

export type CardState =
  | { kind: "hidden" }
  | { kind: "review"; recipeIndex: number; done: number; total: number }
  | { kind: "build" }
  | { kind: "done" };

export function cardState(week: WeekView, review: GroceryReview | undefined, today: string): CardState {
  if (!review || review.weekId !== week.id || review.recipes.length === 0) return { kind: "hidden" };
  const progress = reviewProgress(review);
  const ready = week.status === "draft" ? primaryFor(week, today).primary === "review" : review.hasChoices;
  if (!ready) return { kind: "hidden" };
  if (!progress.finished) return { kind: "review", recipeIndex: firstOpenRecipe(review), done: progress.done, total: progress.total };
  if (week.status === "draft") return { kind: "build" };
  return { kind: "done" };
}

export const reviewDue = (state: CardState) => state.kind === "review" || state.kind === "build";

export function firstOpenRecipe(review: GroceryReview): number {
  const i = review.recipes.findIndex((r) => !recipeDone(r));
  return i >= 0 ? i : Math.max(0, review.recipes.length - 1);
}

export const dayShort = (date: string) => WEEKDAY_SHORT[weekdayOf(date)]!;

export interface RowView {
  row: GroceryRow;
  choice: GroceryChoice;
  label: string;
  quiet: boolean;
  note: string | null;
  decided: RecipeRef | null;
  also: RecipeRef[];
}

export function rowView(review: GroceryReview, recipeId: string, row: GroceryRow): RowView {
  const choice = startingChoice(row);
  const decided = row.choice !== null ? decidedEarlierIn(review, row.key, recipeId) : null;
  const also = otherRecipesWith(review, row.key, recipeId);
  const label =
    choice === "swap" && row.swapName ? displayIngredientName(row.swapName) : choice === "skip" ? "Skipped" : choice === "have" ? "Have" : "Get";
  const note = decided
    ? `decided ${dayShort(decided.date)}, ${decided.title}`
    : also.length
      ? `also ${also.map((a) => `${dayShort(a.date)}, ${a.title}`).join("; ")}`
      : row.inPantry && row.choice === null
        ? "in the pantry"
        : null;
  return { row, choice, label, quiet: choice === "get", note, decided, also };
}

export interface RecipeRows {
  open: RowView[];
  decided: RowView[];
  basics: RowView[];
}

export function recipeRows(review: GroceryReview, recipeId: string): RecipeRows {
  const recipe = review.recipes.find((r) => r.recipeId === recipeId);
  const views = (recipe?.rows ?? []).map((row) => rowView(review, recipeId, row));
  return {
    open: views.filter((v) => !v.row.basic && !v.decided),
    decided: views.filter((v) => !v.row.basic && v.decided),
    basics: views.filter((v) => v.row.basic),
  };
}

export const undecidedOf = (review: GroceryReview, recipeId: string) =>
  review.recipes.find((r) => r.recipeId === recipeId)?.rows.filter(needsAnswer) ?? [];

export function confirmRecipe(review: GroceryReview, recipeId: string) {
  return undecidedOf(review, recipeId).map((row) => ({ key: row.key, choice: startingChoice(row) }));
}

const andList = (items: string[]) =>
  items.length < 2 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;

export function cameOffText(cameOff: NonNullable<GroceryReview["cameOff"]>): string {
  const dinners = andList(cameOff.dinners.map((d) => `${d.title} came off ${WEEKDAY_LONG[weekdayOf(d.date)]}`));
  const left = cameOff.left.length ? `${displayIngredientName(andList(cameOff.left))} left the list.` : "Nothing left the list.";
  return `${dinners}. ${left}`;
}
