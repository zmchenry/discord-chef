import type { FoodMeal } from "../../../../shared/foodLog";
import type { HistoryEntryWire, MealLogInput, MealStatus, Rating } from "../../../../shared/mealHistory";
import type { WeekSlot } from "../../../../shared/planningApi";
import { MEALS, type Meal, type SlotKind } from "../../../../shared/schema";

export type Answer = "planned" | "out" | "other";

export interface LogRow {
  meal: Meal;
  slot: WeekSlot | undefined;
  answer: Answer;
  text: string;
  rating: Rating | null;
}

export interface FoodWrite {
  key: string;
  text: string;
  meal: FoodMeal;
}

const PLANNED_STATUS: Record<SlotKind, MealStatus> = {
  recipe: "eaten",
  leftovers: "eaten",
  custom: "eaten",
  eat_out: "ate_out",
  skip: "skipped",
};

export const plannedOut = (row: LogRow) => row.answer === "planned" && row.slot?.kind === "eat_out";

export const rateable = (row: LogRow) => row.meal === "dinner" && row.answer === "planned" && row.slot?.kind === "recipe";

export function initialRows(slots: WeekSlot[], entries: HistoryEntryWire[], date: string): LogRow[] {
  return MEALS.map((meal) => {
    const slot = slots.find((s) => s.date === date && s.meal === meal);
    const entry = entries.find((e) => e.date === date && e.meal === meal && e.confirmed);
    const row: LogRow = { meal, slot, answer: "planned", text: "", rating: entry?.rating ?? null };
    if (!entry) return row;
    if (entry.status === "swapped") return { ...row, answer: "other", text: entry.freeText ?? "" };
    if (entry.status === "ate_out" && slot?.kind !== "eat_out") return { ...row, answer: "out" };
    return row;
  });
}

export const foodKey = (meal: FoodMeal, text: string) => `${meal}|${text.trim()}`;

export function alreadySaved(rows: LogRow[]): Set<string> {
  return new Set(rows.filter((r) => r.answer === "other" && r.text.trim()).map((r) => foodKey(r.meal, r.text)));
}

export type LogPlan = { ok: true; history: MealLogInput[]; food: FoodWrite[] } | { ok: false; error: string };

export function logPlan(date: string, rows: LogRow[], extra: string, saved: Set<string>): LogPlan {
  const missing = rows.find((r) => r.answer === "other" && !r.text.trim());
  if (missing) return { ok: false, error: `Say what you had for ${missing.meal} instead.` };

  const history: MealLogInput[] = [];
  const food: FoodWrite[] = [];
  for (const row of rows) {
    const text = row.text.trim();
    if (row.answer === "planned") {
      if (!row.slot) continue;
      const status = PLANNED_STATUS[row.slot.kind];
      history.push({ date, meal: row.meal, status, ...(rateable(row) ? { rating: row.rating } : {}) });
      if (plannedOut(row) && text) food.push({ key: foodKey(row.meal, text), text, meal: row.meal });
      continue;
    }
    history.push(
      row.answer === "out"
        ? { date, meal: row.meal, status: "ate_out" }
        : { date, meal: row.meal, status: "swapped", recipeId: null, freeText: text.slice(0, 120) },
    );
    if (text) food.push({ key: foodKey(row.meal, text), text, meal: row.meal });
  }
  const snack = extra.trim();
  if (snack) food.push({ key: foodKey("snack", snack), text: snack, meal: "snack" });
  return { ok: true, history, food: food.filter((f) => !saved.has(f.key)) };
}
