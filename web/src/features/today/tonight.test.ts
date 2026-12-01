import { describe, expect, it } from "vitest";

import { weekDates, type WeekSlot, type WeekView } from "../../../../shared/planningApi";
import type { StructuredRecipe } from "../../../../shared/recipePresentation";
import { laterOpenDinner, tomorrowLine, tonightOf } from "./tonight";

const SUN = "2026-11-29";
const [, mon, tue, wed, , , sat] = weekDates(SUN);

const slot = (date: string, kind: WeekSlot["kind"], title?: string): WeekSlot => ({
  date,
  meal: "dinner",
  kind,
  recipeId: kind === "recipe" ? `r-${title}` : null,
  recipe: kind === "recipe" ? { id: `r-${title}`, title: title!, icon: null, totalMinutes: null } : null,
  freeText: kind === "custom" ? (title ?? null) : null,
  linkUrl: null,
  source: "manual",
  locked: false,
});

const recipe = (instructions: string[], ingredients: number) =>
  ({ id: "r", title: "Tofu Stir Fry", instructions, ingredients: Array.from({ length: ingredients }, (_, id) => ({ id })) }) as unknown as StructuredRecipe;

const week = (id: string, slots: WeekSlot[]): WeekView => ({
  id,
  status: "planned",
  changedSinceFinish: false,
  days: weekDates(id).map((date, weekday) => ({ date, weekday, theme: null, constraints: [], events: [] })),
  slots,
  summary: { filled: slots.length, total: 21, estCostCents: null, shared: [] },
  calendar: "none",
  calendarFetchedAt: null,
  clashes: [],
});

describe("tonightOf", () => {
  it("cooks a recipe with steps", () => {
    expect(tonightOf(slot(wed!, "recipe", "Burger Bowls"), recipe(["Brown the beef"], 8), undefined).kind).toBe("cook");
  });

  it("asks for steps when a recipe has none, with or without ingredients", () => {
    expect(tonightOf(slot(mon!, "recipe", "Tofu Stir Fry"), recipe([], 0), undefined).kind).toBe("no-steps");
    expect(tonightOf(slot(mon!, "recipe", "Fajitas"), recipe([], 6), undefined).kind).toBe("no-steps");
  });

  it("waits for the recipe to load", () => {
    expect(tonightOf(slot(mon!, "recipe", "Tofu Stir Fry"), undefined, undefined)).toEqual({ kind: "loading" });
  });

  it("names the dinner leftovers come from", () => {
    expect(tonightOf(slot(tue!, "leftovers"), undefined, slot(mon!, "recipe", "Chili"))).toEqual({ kind: "leftovers", from: "Chili" });
    expect(tonightOf(slot(tue!, "leftovers"), undefined, undefined)).toEqual({ kind: "leftovers", from: null });
  });

  it("has nothing to cook for a typed meal, eat out, skip or an empty night", () => {
    expect(tonightOf(slot(wed!, "custom", "Pizza night"), undefined, undefined).kind).toBe("typed");
    expect(tonightOf(slot(sat!, "eat_out"), undefined, undefined)).toEqual({ kind: "eat_out" });
    expect(tonightOf(slot(sat!, "skip"), undefined, undefined)).toEqual({ kind: "skip" });
    expect(tonightOf(undefined, undefined, undefined)).toEqual({ kind: "none" });
  });
});

describe("tomorrowLine", () => {
  it("reads Saturday's tomorrow from next week", () => {
    const next = week("2026-12-06", [slot("2026-12-06", "recipe", "Chicken and Zucchini Bake")]);
    expect(tomorrowLine([week(SUN, []), next], sat!)).toBe("Chicken and Zucchini Bake");
  });

  it("says nothing yet when tomorrow is empty", () => {
    expect(tomorrowLine([week(SUN, [])], mon!)).toBe("Nothing yet");
  });
});

describe("laterOpenDinner", () => {
  it("finds the first open dinner after tomorrow", () => {
    const w = week(SUN, weekDates(SUN).slice(0, 6).map((d) => slot(d, "recipe", "x")));
    expect(laterOpenDinner(w, mon!)).toEqual({ date: sat, label: "Saturday has no dinner yet" });
  });

  it("is null when tomorrow is the only open day", () => {
    const w = week(SUN, weekDates(SUN).filter((d) => d !== tue).map((d) => slot(d, "recipe", "x")));
    expect(laterOpenDinner(w, mon!)).toBeNull();
  });
});
