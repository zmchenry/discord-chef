import { weekDates, type WeekSlot, type WeekView } from "../../../../shared/planningApi";
import { slotTitle } from "../planning/format";

// What a slot says in the compact week: the recipe, the typed meal,
// "Leftovers: Chili" (the dinner before; the first day's comes from the
// server), or a marker.
export function slotLabel(week: WeekView, slot: WeekSlot | undefined, leftoversFrom: Record<string, string>): string | null {
  if (!slot) return null;
  if (slot.kind === "leftovers" && slot.meal === "lunch") {
    const i = weekDates(week.id).indexOf(slot.date);
    const before = i > 0 ? week.slots.find((s) => s.date === weekDates(week.id)[i - 1] && s.meal === "dinner") : undefined;
    const from = before?.kind === "recipe" ? before.recipe?.title : leftoversFrom[slot.date];
    if (from) return `Leftovers: ${from}`;
  }
  return slotTitle(slot);
}

// The first day without a dinner; with every dinner set, the first of
// breakfasts and lunches with an open day, else the review.
export function firstOpenStep(week: WeekView): number {
  const i = week.days.findIndex((d) => !week.slots.some((s) => s.date === d.date && s.meal === "dinner"));
  if (i >= 0) return i;
  const count = (meal: string) => week.slots.filter((s) => s.meal === meal).length;
  return count("breakfast") < 7 ? 7 : count("lunch") < 7 ? 8 : 9;
}

export function startStep(week: WeekView, startDate?: string): number {
  const i = startDate ? week.days.findIndex((d) => d.date === startDate) : -1;
  return i >= 0 ? i : firstOpenStep(week);
}
