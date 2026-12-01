import { parseSteps } from "../../../../shared/recipeStructure";
import { addDays, WEEKDAY_LONG, weekdayOf, type WeekSlot, type WeekView } from "../../../../shared/planningApi";
import type { StructuredRecipe } from "../../../../shared/recipePresentation";
import { slotTitle } from "../planning/format";

export type Tonight =
  | { kind: "none" }
  | { kind: "loading" }
  | { kind: "cook"; recipe: StructuredRecipe }
  | { kind: "no-steps"; recipe: StructuredRecipe }
  | { kind: "typed"; slot: WeekSlot }
  | { kind: "leftovers"; from: string | null }
  | { kind: "eat_out" }
  | { kind: "skip" };

export function tonightOf(slot: WeekSlot | undefined, recipe: StructuredRecipe | undefined, before: WeekSlot | undefined): Tonight {
  if (!slot) return { kind: "none" };
  switch (slot.kind) {
    case "recipe":
      if (!recipe) return { kind: "loading" };
      return parseSteps(recipe.instructions).length > 0 ? { kind: "cook", recipe } : { kind: "no-steps", recipe };
    case "custom":
      return { kind: "typed", slot };
    case "leftovers":
      return { kind: "leftovers", from: before?.kind === "recipe" ? (before.recipe?.title ?? null) : null };
    case "eat_out":
      return { kind: "eat_out" };
    case "skip":
      return { kind: "skip" };
  }
}

export const dinnerOn = (weeks: WeekView[], date: string) =>
  weeks.flatMap((w) => w.slots).find((s) => s.date === date && s.meal === "dinner");

export function tomorrowLine(weeks: WeekView[], date: string): string {
  const slot = dinnerOn(weeks, addDays(date, 1));
  return slot ? slotTitle(slot) : "Nothing yet";
}

export function laterOpenDinner(week: WeekView, date: string): { date: string; label: string } | null {
  const open = week.days.find((d) => d.date > addDays(date, 1) && !week.slots.some((s) => s.date === d.date && s.meal === "dinner"));
  return open ? { date: open.date, label: `${WEEKDAY_LONG[weekdayOf(open.date)]} has no dinner yet` } : null;
}
