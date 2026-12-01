import { describe, expect, it } from "vitest";

import { weekDates, type WeekSlot, type WeekView } from "../../../../shared/planningApi";
import { MEALS } from "../../../../shared/schema";
import { primaryFor } from "./primary";

const SUN = "2026-11-29";
const dates = weekDates(SUN);

const filled = (except: { date: string; meal: string }[] = []): WeekSlot[] =>
  dates.flatMap((date) =>
    MEALS.filter((meal) => !except.some((e) => e.date === date && e.meal === meal)).map((meal) => ({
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

const week = (slots: WeekSlot[], status: WeekView["status"] = "planned", id = SUN): WeekView => ({
  id,
  status,
  changedSinceFinish: false,
  days: weekDates(id).map((date, weekday) => ({ date, weekday, theme: null, constraints: [], events: [] })),
  slots,
  summary: { filled: slots.length, total: 21, estCostCents: null, shared: [] },
  calendar: "none",
  calendarFetchedAt: null,
  clashes: [],
});

describe("primaryFor", () => {
  it("ignores last Sunday's empty dinner once it has passed", () => {
    const w = week(filled([{ date: SUN, meal: "dinner" }]));
    expect(primaryFor(w, dates[1]!).primary).toBe("shop");
  });

  it("still plans when today's dinner is open", () => {
    const w = week(filled([{ date: dates[3]!, meal: "dinner" }]));
    expect(primaryFor(w, dates[3]!)).toMatchObject({ primary: "plan", openDinners: 1 });
  });

  it("ignores past empty breakfasts and lunches too", () => {
    const w = week(filled([{ date: SUN, meal: "breakfast" }, { date: SUN, meal: "lunch" }]));
    expect(primaryFor(w, dates[2]!)).toMatchObject({ primary: "shop", openBL: 0 });
  });

  it("asks to review the groceries of a fully planned draft", () => {
    expect(primaryFor(week(filled(), "draft"), dates[2]!).primary).toBe("review");
  });

  it("goes to the list, not \"Save changes\", when a planned week changed after its list was built", () => {
    expect(primaryFor({ ...week(filled()), changedSinceFinish: true }, dates[2]!).primary).toBe("shop");
  });

  it("counts every day of next week", () => {
    const next = "2026-12-06";
    expect(primaryFor(week([], "draft", next), dates[2]!)).toMatchObject({ primary: "plan", openDinners: 7, openBL: 14 });
  });

  it("asks to fill breakfasts and lunches once the dinners are in", () => {
    const w = week(filled([{ date: dates[5]!, meal: "lunch" }]), "draft");
    expect(primaryFor(w, dates[1]!)).toMatchObject({ primary: "fillBL", openBL: 1 });
  });
});
