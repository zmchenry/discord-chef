import { describe, expect, it } from "vitest";

import { weekDates, type WeekView } from "../../../../shared/planningApi";
import { startStep } from "../guidedDinners/logic";
import { nextPickLabel } from "./moment";

const SUN = "2026-12-06";
const week = (dinners: string[]): WeekView => ({
  id: SUN,
  status: "draft",
  changedSinceFinish: false,
  days: weekDates(SUN).map((date, weekday) => ({
    date,
    weekday,
    theme: weekday === 2 ? { weekday, label: "Taco Tuesday", tags: [], meals: ["dinner"] } : null,
    constraints: [],
    events: [],
  })),
  slots: dinners.map((date) => ({
    date,
    meal: "dinner",
    kind: "recipe",
    recipeId: "r",
    recipe: null,
    freeText: null,
    linkUrl: null,
    source: "manual",
    locked: false,
  })),
  summary: { filled: dinners.length, total: 21, estCostCents: null, shared: [] },
  calendar: "none",
  calendarFetchedAt: null,
  clashes: [],
});

const [sun, mon, , wed] = weekDates(SUN);

describe("nextPickLabel", () => {
  it("names the first open day by its dinner theme", () => {
    expect(nextPickLabel(week([sun!, mon!]), SUN)).toBe("Pick Taco Tuesday");
  });

  it("names the weekday when the day has no theme", () => {
    expect(nextPickLabel(week([]), SUN)).toBe("Pick Sunday");
  });

  it("skips open days before the given date", () => {
    expect(nextPickLabel(week([wed!]), weekDates(SUN)[3]!)).toBe("Pick Thursday");
  });
});

describe("startStep", () => {
  it("opens the flow at the given day", () => {
    expect(startStep(week([]), wed)).toBe(3);
  });

  it("falls back to the first open day", () => {
    expect(startStep(week([sun!]))).toBe(1);
    expect(startStep(week([sun!]), "2026-01-01")).toBe(1);
  });
});
