import { describe, expect, it } from "vitest";

import type { WeekSlot } from "../../../../shared/planningApi";
import { slotToSet } from "./queries";

const typed: WeekSlot = {
  date: "2026-12-01",
  meal: "dinner",
  kind: "custom",
  recipeId: null,
  recipe: null,
  freeText: "tacos",
  linkUrl: "https://www.instagram.com/reel/abc/",
  source: "manual",
  locked: false,
};

describe("slotToSet", () => {
  it("keeps a typed slot's text and link, so a lock toggle sends them", () => {
    expect({ ...slotToSet(typed), locked: !typed.locked }).toEqual({
      kind: "custom",
      recipeId: null,
      freeText: "tacos",
      linkUrl: "https://www.instagram.com/reel/abc/",
      locked: true,
    });
  });

  it("keeps a recipe slot's recipe", () => {
    expect(slotToSet({ ...typed, kind: "recipe", recipeId: "r1", freeText: null, linkUrl: null })).toEqual({
      kind: "recipe",
      recipeId: "r1",
      freeText: null,
      linkUrl: null,
    });
  });
});
