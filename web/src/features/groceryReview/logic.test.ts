import { describe, expect, it } from "vitest";

import type { GroceryReview, GroceryRow } from "../../../../shared/groceryReview";
import { weekDates, type WeekSlot, type WeekView } from "../../../../shared/planningApi";
import { MEALS } from "../../../../shared/schema";
import { cameOffText, cardState, confirmRecipe, recipeRows, rowView } from "./logic";

const SUN = "2026-12-06";
const dates = weekDates(SUN);

const slots = (open: string[] = []): WeekSlot[] =>
  dates.flatMap((date) =>
    MEALS.filter((meal) => !open.includes(`${date}:${meal}`)).map((meal) => ({
      date,
      meal,
      kind: "recipe" as const,
      recipeId: "r",
      recipe: null,
      freeText: null,
      linkUrl: null,
      source: "manual" as const,
      locked: false,
    })),
  );

const week = (status: WeekView["status"], open: string[] = []): WeekView => ({
  id: SUN,
  status,
  changedSinceFinish: false,
  days: dates.map((date, weekday) => ({ date, weekday, theme: null, constraints: [], events: [] })),
  slots: slots(open),
  summary: { filled: 21, total: 21, estCostCents: null, shared: [] },
  calendar: "none",
  calendarFetchedAt: null,
  clashes: [],
});

const row = (name: string, extra: Partial<GroceryRow> = {}): GroceryRow => ({
  key: `n:${name}`,
  ingredientId: null,
  name,
  amount: null,
  basic: false,
  inPantry: false,
  choice: null,
  swapName: null,
  ...extra,
});

const review = (over: Partial<GroceryReview> = {}): GroceryReview => ({
  weekId: SUN,
  status: "draft",
  hasList: false,
  hasChoices: false,
  nothingToReview: [],
  cameOff: null,
  recipes: [
    {
      recipeId: "bake",
      title: "Chicken and Zucchini Bake",
      date: dates[0]!,
      meal: "dinner",
      rows: [row("zucchini"), row("sour cream", { choice: "swap", swapName: "greek yogurt" }), row("kosher salt", { basic: true })],
    },
    {
      recipeId: "kabobs",
      title: "Shrimp and Veggie Kabobs",
      date: dates[5]!,
      meal: "dinner",
      rows: [row("zucchini"), row("peanut butter", { inPantry: true }), row("cilantro", { choice: "skip" })],
    },
  ],
  ...over,
});

describe("cardState", () => {
  it("waits until a draft's meals are all picked", () => {
    expect(cardState(week("draft", [`${dates[3]}:dinner`]), review(), SUN).kind).toBe("hidden");
    expect(cardState(week("draft"), review(), SUN)).toMatchObject({ kind: "review", recipeIndex: 0, done: 0, total: 2 });
  });

  it("doesn't nag a planned week that was never reviewed", () => {
    expect(cardState(week("planned"), review({ status: "planned" }), SUN).kind).toBe("hidden");
    expect(cardState(week("planned"), review({ status: "planned", hasChoices: true }), SUN).kind).toBe("review");
  });

  it("offers to build the list once every ingredient is decided, then shows done", () => {
    const decided = review({
      hasChoices: true,
      recipes: review().recipes.map((r) => ({ ...r, rows: r.rows.map((x) => ({ ...x, choice: x.choice ?? "get" })) })),
    });
    expect(cardState(week("draft"), decided, SUN).kind).toBe("build");
    expect(cardState(week("planned"), { ...decided, status: "planned" }, SUN)).toEqual({ kind: "done" });
  });
});

describe("rows", () => {
  it("labels each row with its choice, quiet when it's Get", () => {
    const r = review();
    const [zucchini, sourCream] = r.recipes[0]!.rows;
    expect(rowView(r, "bake", zucchini!)).toMatchObject({ label: "Get", quiet: true, note: "also Fri, Shrimp and Veggie Kabobs" });
    expect(rowView(r, "bake", sourCream!)).toMatchObject({ label: "Greek yogurt", quiet: false });
    const kabobs = r.recipes[1]!.rows;
    expect(rowView(r, "kabobs", kabobs[1]!)).toMatchObject({ label: "Have", note: "in the pantry" });
    expect(rowView(r, "kabobs", kabobs[2]!)).toMatchObject({ label: "Skipped" });
  });

  it("puts rows decided in an earlier recipe after the rest, and basics apart", () => {
    const r = review();
    r.recipes[0]!.rows[0]!.choice = "have";
    r.recipes[1]!.rows[0]!.choice = "have";
    const kabobs = recipeRows(r, "kabobs");
    expect(kabobs.open.map((v) => v.row.name)).toEqual(["peanut butter", "cilantro"]);
    expect(kabobs.decided.map((v) => [v.row.name, v.note])).toEqual([["zucchini", "decided Sun, Chicken and Zucchini Bake"]]);
    expect(recipeRows(r, "bake").basics.map((v) => v.row.name)).toEqual(["kosher salt"]);
  });

  it("Next saves the undecided rows as they stand", () => {
    expect(confirmRecipe(review(), "kabobs")).toEqual([
      { key: "n:zucchini", choice: "get" },
      { key: "n:peanut butter", choice: "have" },
    ]);
  });
});

describe("cameOffText", () => {
  it("names the dinner, its day and what left the list", () => {
    expect(
      cameOffText({
        dinners: [{ title: "Tacos", date: dates[2]! }],
        left: ["lean ground beef", "taco seasoning", "romaine lettuce"],
      }),
    ).toBe("Tacos came off Tuesday. Lean ground beef, taco seasoning and romaine lettuce left the list.");
  });

  it("says so when everything is still needed by another dinner", () => {
    expect(
      cameOffText({ dinners: [{ title: "Tacos", date: dates[2]! }, { title: "Fish Tacos", date: dates[5]! }], left: [] }),
    ).toBe("Tacos came off Tuesday and Fish Tacos came off Friday. Nothing left the list.");
  });
});
