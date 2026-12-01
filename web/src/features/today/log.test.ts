import { describe, expect, it } from "vitest";

import type { HistoryEntryWire } from "../../../../shared/mealHistory";
import type { WeekSlot } from "../../../../shared/planningApi";
import type { Meal } from "../../../../shared/schema";
import { alreadySaved, initialRows, logPlan, type LogRow } from "./log";

const WED = "2026-12-02";

const slot = (meal: Meal, kind: WeekSlot["kind"] = "recipe"): WeekSlot => ({
  date: WED,
  meal,
  kind,
  recipeId: kind === "recipe" ? `r-${meal}` : null,
  recipe: kind === "recipe" ? { id: `r-${meal}`, title: meal, icon: null, totalMinutes: null } : null,
  freeText: null,
  linkUrl: null,
  source: "manual",
  locked: false,
});

const rows = (overrides: Partial<Record<Meal, Partial<LogRow>>> = {}): LogRow[] =>
  (["breakfast", "lunch", "dinner"] as const).map((meal) => ({
    meal,
    slot: slot(meal),
    answer: "planned",
    text: "",
    rating: null,
    ...overrides[meal],
  }));

describe("logPlan", () => {
  it("confirms every planned meal, with the dinner rating", () => {
    const plan = logPlan(WED, rows({ dinner: { rating: 1 } }), "", new Set());
    expect(plan).toEqual({
      ok: true,
      history: [
        { date: WED, meal: "breakfast", status: "eaten" },
        { date: WED, meal: "lunch", status: "eaten" },
        { date: WED, meal: "dinner", status: "eaten", rating: 1 },
      ],
      food: [],
    });
  });

  it("logs breakfast out and parses what was eaten under breakfast, not dinner", () => {
    const plan = logPlan(WED, rows({ breakfast: { answer: "out", text: "Iced latte, bacon egg and cheese wrap" } }), "", new Set());
    expect(plan.ok && plan.history[0]).toEqual({ date: WED, meal: "breakfast", status: "ate_out" });
    expect(plan.ok && plan.food).toEqual([
      { key: "breakfast|Iced latte, bacon egg and cheese wrap", text: "Iced latte, bacon egg and cheese wrap", meal: "breakfast" },
    ]);
  });

  it("saves Out with no text as ate out only", () => {
    const plan = logPlan(WED, rows({ lunch: { answer: "out" } }), "", new Set());
    expect(plan.ok && plan.history[1]).toEqual({ date: WED, meal: "lunch", status: "ate_out" });
    expect(plan.ok && plan.food).toEqual([]);
  });

  it("saves Other as a swap with its text, and parses the text under that meal", () => {
    const plan = logPlan(WED, rows({ dinner: { answer: "other", text: "Frozen pizza", rating: 1 } }), "", new Set());
    expect(plan.ok && plan.history[2]).toEqual({ date: WED, meal: "dinner", status: "swapped", recipeId: null, freeText: "Frozen pizza" });
    expect(plan.ok && plan.food).toEqual([{ key: "dinner|Frozen pizza", text: "Frozen pizza", meal: "dinner" }]);
  });

  it("needs text for Other", () => {
    expect(logPlan(WED, rows({ lunch: { answer: "other", text: "  " } }), "", new Set())).toEqual({
      ok: false,
      error: "Say what you had for lunch instead.",
    });
  });

  it("saves Anything else as a snack", () => {
    const plan = logPlan(WED, rows(), "2 beers, a bowl of ice cream", new Set());
    expect(plan.ok && plan.food).toEqual([{ key: "snack|2 beers, a bowl of ice cream", text: "2 beers, a bowl of ice cream", meal: "snack" }]);
  });

  it("confirms a planned eat out or skip as what was planned", () => {
    const plan = logPlan(WED, rows({ lunch: { slot: slot("lunch", "eat_out") }, dinner: { slot: slot("dinner", "skip") } }), "", new Set());
    expect(plan.ok && plan.history.map((h) => h.status)).toEqual(["eaten", "ate_out", "skipped"]);
  });

  it("parses what was had on a planned-out breakfast left on Planned", () => {
    const plan = logPlan(WED, rows({ breakfast: { slot: slot("breakfast", "eat_out"), text: "Dunkin: shaken espresso, Wake-Up Wrap" } }), "", new Set());
    expect(plan.ok && plan.history[0]).toEqual({ date: WED, meal: "breakfast", status: "ate_out" });
    expect(plan.ok && plan.food).toEqual([
      { key: "breakfast|Dunkin: shaken espresso, Wake-Up Wrap", text: "Dunkin: shaken espresso, Wake-Up Wrap", meal: "breakfast" },
    ]);
  });

  it("writes nothing for a meal with nothing planned left as is", () => {
    const plan = logPlan(WED, rows({ breakfast: { slot: undefined } }), "", new Set());
    expect(plan.ok && plan.history.map((h) => h.meal)).toEqual(["lunch", "dinner"]);
  });

  it("logs Out on a meal with nothing planned", () => {
    const plan = logPlan(WED, rows({ breakfast: { slot: undefined, answer: "out", text: "Bagel" } }), "", new Set());
    expect(plan.ok && plan.history[0]).toEqual({ date: WED, meal: "breakfast", status: "ate_out" });
  });

  it("rates only a planned recipe dinner", () => {
    const plan = logPlan(WED, rows({ dinner: { slot: slot("dinner", "leftovers"), rating: 1 } }), "", new Set());
    expect(plan.ok && plan.history[2]).toEqual({ date: WED, meal: "dinner", status: "eaten" });
  });

  it("skips food already saved, so a retry or a re-save doesn't log it twice", () => {
    const r = rows({ dinner: { answer: "other", text: "Frozen pizza" } });
    const plan = logPlan(WED, r, "Ice cream", alreadySaved(r));
    expect(plan.ok && plan.food.map((f) => f.key)).toEqual(["snack|Ice cream"]);
  });
});

describe("initialRows", () => {
  const entry = (meal: Meal, status: HistoryEntryWire["status"], extra: Partial<HistoryEntryWire> = {}) =>
    ({ date: WED, meal, status, confirmed: true, freeText: null, rating: null, ...extra }) as HistoryEntryWire;

  it("defaults every meal to Planned", () => {
    expect(initialRows([slot("dinner")], [], WED).map((r) => r.answer)).toEqual(["planned", "planned", "planned"]);
  });

  it("reopens a saved day with its answers", () => {
    const r = initialRows(
      [slot("breakfast"), slot("lunch"), slot("dinner")],
      [entry("breakfast", "ate_out"), entry("lunch", "swapped", { freeText: "Soup" }), entry("dinner", "eaten", { rating: -1 })],
      WED,
    );
    expect(r.map(({ answer, text, rating }) => ({ answer, text, rating }))).toEqual([
      { answer: "out", text: "", rating: null },
      { answer: "other", text: "Soup", rating: null },
      { answer: "planned", text: "", rating: -1 },
    ]);
  });
});
