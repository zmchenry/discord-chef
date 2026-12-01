import { describe, expect, it } from "vitest";

import type { HistoryEntryWire } from "../../../../shared/mealHistory";
import { confirmLabel, entryPlanned, entryRecipePath, entryTitle } from "./format";

const entry = (over: Partial<HistoryEntryWire>): HistoryEntryWire => ({
  date: "2026-11-24",
  meal: "dinner",
  status: "eaten",
  confirmed: true,
  plannedKind: "custom",
  plannedRecipeId: null,
  plannedText: "tacos",
  plannedTitle: "tacos",
  recipeId: null,
  freeText: null,
  rating: null,
  note: null,
  loggedBy: null,
  recipe: null,
  ...over,
});

const sandwiches = { id: "r1", title: "Bacon and Egg Breakfast Sandwiches", icon: null, imageUrl: null };
const planned = { plannedKind: "recipe" as const, plannedRecipeId: "r1", plannedText: null, plannedTitle: sandwiches.title };

describe("entryTitle", () => {
  it("says what happened for a skip or ate-out, and names the typed meal as planned", () => {
    expect(entryTitle(entry({ status: "skipped" }))).toBe("Skipped");
    expect(entryPlanned(entry({ status: "skipped" }))).toBe("tacos");
    expect(entryTitle(entry({ status: "ate_out" }))).toBe("Ate out");
    expect(entryPlanned(entry({ status: "ate_out" }))).toBe("tacos");
  });

  it("puts the planned recipe under an ate-out, not in the title", () => {
    const e = entry({ ...planned, status: "ate_out" });
    expect(entryTitle(e)).toBe("Ate out");
    expect(entryPlanned(e)).toBe("Bacon and Egg Breakfast Sandwiches");
  });

  it("has no planned line when nothing was planned by name", () => {
    expect(entryPlanned(entry({ status: "skipped", plannedKind: "skip", plannedText: null, plannedTitle: null }))).toBeNull();
    expect(entryPlanned(entry({ status: "ate_out", plannedKind: "eat_out", plannedText: null, plannedTitle: null }))).toBeNull();
    expect(entryPlanned(entry({ ...planned, recipe: sandwiches }))).toBeNull();
  });

  it("calls skipped leftovers leftovers, not the dinner they came from", () => {
    expect(entryPlanned(entry({ ...planned, plannedKind: "leftovers", status: "skipped" }))).toBe("Leftovers");
  });
});

describe("confirmLabel", () => {
  it("names the recipe when eaten, and the meal otherwise", () => {
    expect(confirmLabel(entry({ ...planned, recipe: sandwiches }), "2026-11-24")).toBe("Ate Bacon and Egg Breakfast Sandwiches");
    expect(confirmLabel(entry({ status: "ate_out", plannedKind: "eat_out", plannedText: null, plannedTitle: null }), "2026-11-24")).toBe("Ate out for today's dinner");
    expect(confirmLabel(entry({ status: "skipped", meal: "lunch" }), "2026-11-25")).toBe("Skipped for yesterday's lunch");
  });
});

describe("entryRecipePath", () => {
  it("links a recipe that was eaten or swapped in", () => {
    expect(entryRecipePath(entry({ ...planned, recipeId: "r1", recipe: sandwiches }))).toBe("/recipes/r1");
    expect(entryRecipePath(entry({ status: "swapped", recipeId: "r1", recipe: sandwiches }))).toBe("/recipes/r1");
  });

  it("doesn't link ate-out, skipped, leftovers, typed meals or free text", () => {
    expect(entryRecipePath(entry({ ...planned, status: "ate_out" }))).toBeNull();
    expect(entryRecipePath(entry({ ...planned, status: "skipped" }))).toBeNull();
    expect(entryRecipePath(entry({ ...planned, plannedKind: "leftovers", recipe: sandwiches }))).toBeNull();
    expect(entryRecipePath(entry({}))).toBeNull();
    expect(entryRecipePath(entry({ status: "swapped", freeText: "Frozen pizza" }))).toBeNull();
  });
});
