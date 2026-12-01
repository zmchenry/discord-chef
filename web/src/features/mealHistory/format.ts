import { Ban, Check, Repeat, Shuffle, Utensils, type LucideIcon } from "lucide-react";

import type { HistoryEntryWire, MealStatus } from "../../../../shared/mealHistory";
import { MEAL_LABEL } from "../planning/format";

export const STATUS: Record<MealStatus, { label: string; icon: LucideIcon }> = {
  eaten: { label: "Ate it", icon: Check },
  skipped: { label: "Skipped", icon: Ban },
  ate_out: { label: "Ate out", icon: Utensils },
  swapped: { label: "Something else", icon: Shuffle },
};

/** What the row is called: what happened for a skip or ate-out, else the recipe, the free text or the typed meal. */
export function entryTitle(e: HistoryEntryWire): string {
  if (e.status === "ate_out" || e.status === "skipped") return STATUS[e.status].label;
  if (e.status === "swapped") return e.recipe?.title ?? e.freeText ?? "Something else";
  if (e.plannedKind === "leftovers") return "Leftovers";
  return e.recipe?.title ?? e.plannedText ?? "A meal";
}

export const skippedOrOut = (e: Pick<HistoryEntryWire, "status">) => e.status === "ate_out" || e.status === "skipped";

/** The meal a skip or ate-out replaced, for a "planned: …" line. */
export function entryPlanned(e: HistoryEntryWire): string | null {
  if (!skippedOrOut(e)) return null;
  if (e.plannedKind === "leftovers") return "Leftovers";
  return e.plannedTitle;
}

/** The check-in card's one-tap button: "Ate Tofu Stir Fry", or "Ate out for today's dinner". */
export function confirmLabel(e: HistoryEntryWire, today: string): string {
  if (e.status === "eaten") return `Ate ${entryTitle(e)}`;
  return `${STATUS[e.status].label} for ${e.date === today ? "today's" : "yesterday's"} ${MEAL_LABEL[e.meal].toLowerCase()}`;
}

/** The recipe page for a recipe that was actually eaten; leftovers, typed meals, skips and ate-outs have none. */
export function entryRecipePath(e: HistoryEntryWire): string | null {
  if (!e.recipe) return null;
  if (e.status === "swapped" || (e.status === "eaten" && e.plannedKind !== "leftovers")) return `/recipes/${encodeURIComponent(e.recipe.id)}`;
  return null;
}

export const entryIcon = (e: HistoryEntryWire): LucideIcon | null =>
  e.plannedKind === "leftovers" && e.status === "eaten" ? Repeat : null;

const daysBetween = (a: string, b: string) =>
  Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);

/** "today", "yesterday", "12 days ago", "5 weeks ago". */
export function ago(date: string, today: string): string {
  const d = daysBetween(date, today);
  if (d <= 0) return "today";
  if (d === 1) return "yesterday";
  if (d < 21) return `${d} days ago`;
  if (d < 70) return `${Math.floor(d / 7)} weeks ago`;
  return `${Math.floor(d / 30)} months ago`;
}
