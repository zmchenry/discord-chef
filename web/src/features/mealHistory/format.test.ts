import { describe, expect, it } from "vitest";

import type { HistoryEntryWire } from "../../../../shared/mealHistory";
import { entryTitle } from "./format";

const entry = (over: Partial<HistoryEntryWire>): HistoryEntryWire => ({
  date: "2026-11-24",
  meal: "dinner",
  status: "eaten",
  confirmed: true,
  plannedKind: "custom",
  plannedRecipeId: null,
  plannedText: "tacos",
  recipeId: null,
  freeText: null,
  rating: null,
  note: null,
  loggedBy: null,
  recipe: null,
  ...over,
});

describe("entryTitle", () => {
  it("keeps a typed meal's name when it was skipped or eaten out", () => {
    expect(entryTitle(entry({ status: "skipped" }))).toBe("tacos");
    expect(entryTitle(entry({ status: "ate_out" }))).toBe("tacos");
  });

  it("names the marker when nothing was planned by name", () => {
    expect(entryTitle(entry({ status: "skipped", plannedKind: "skip", plannedText: null }))).toBe("Skipped");
    expect(entryTitle(entry({ status: "ate_out", plannedKind: "eat_out", plannedText: null }))).toBe("Ate out");
  });
});
