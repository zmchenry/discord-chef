import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { BreakfastOption, BreakfastOptions } from "../../../../shared/guidedDinners";
import { weekDates, type WeekSlot, type WeekView } from "../../../../shared/planningApi";
import type { Meal, SlotKind } from "../../../../shared/schema";
import { renderAt } from "../../test/render";
import { dayOptions, optionNote, outReason, timeLabel } from "./breakfast";
import { BreakfastStep } from "./BreakfastStep";
import { firstOpenStep } from "./logic";

const SUN = "2026-12-06";
const DATES = weekDates(SUN);
const opt = (id: string, over: Partial<BreakfastOption> = {}): BreakfastOption => ({
  id,
  title: id,
  icon: null,
  minutes: 5,
  makeAhead: false,
  lastHad: null,
  ...over,
});
const OPTIONS: BreakfastOptions = {
  weekday: [opt("Yogurt", { lastHad: "2026-11-20" }), opt("Oats", { makeAhead: true }), opt("Toast", { lastHad: "2026-12-01" })],
  weekend: [opt("Pancakes", { minutes: 35 })],
};
const slot = (date: string, meal: Meal, kind: SlotKind, recipeId: string | null = null): WeekSlot => ({
  date,
  meal,
  kind,
  recipeId,
  recipe: recipeId ? { id: recipeId, title: recipeId, icon: null, totalMinutes: null } : null,
  freeText: null,
  linkUrl: null,
  source: "auto",
  locked: false,
});
const week = (slots: WeekSlot[], outOnWed = false): WeekView => ({
  id: SUN,
  status: "draft",
  changedSinceFinish: false,
  days: DATES.map((date, weekday) => ({
    date,
    weekday,
    theme: null,
    constraints: outOnWed && weekday === 3 ? [{ kind: "eat_out", meals: ["breakfast"], reason: "Brunch with the Parkers" }] : [],
    events: [],
  })),
  slots,
  summary: { filled: slots.length, total: 21, estCostCents: null, shared: [] },
  calendar: "none",
  calendarFetchedAt: null,
  clashes: [],
});

describe("breakfast labels", () => {
  it("says made ahead, minutes, or nothing", () => {
    expect(timeLabel({ makeAhead: true, minutes: 30 })).toBe("Made ahead");
    expect(timeLabel({ makeAhead: false, minutes: 5 })).toBe("5 min");
    expect(timeLabel({ makeAhead: false, minutes: null })).toBeNull();
  });

  it("orders a weekday's options longest ago first, with this week's picks last", () => {
    const w = week([slot(DATES[1]!, "breakfast", "recipe", "Oats"), slot(DATES[2]!, "breakfast", "recipe", "Yogurt")]);
    const rows = dayOptions(OPTIONS, w, DATES[2]!);
    expect(rows.map((r) => r.option.id)).toEqual(["Yogurt", "Toast", "Oats"]);
    expect(rows.map(optionNote)).toEqual(["5 min · last had Nov 20", "5 min · last had Dec 1", "Monday this week"]);
  });

  it("offers the weekend list on Saturday", () => {
    expect(dayOptions(OPTIONS, week([]), DATES[6]!).map((r) => r.option.id)).toEqual(["Pancakes"]);
    expect(optionNote(dayOptions(OPTIONS, week([]), DATES[6]!)[0]!)).toBe("35 min · never planned");
  });

  it("explains an out morning by the calendar, then the usual days", () => {
    expect(outReason(week([], true).days[3]!, [])).toBe("Brunch with the Parkers");
    expect(outReason(week([]).days[3]!, [3])).toBe("Usually out on Wednesday");
    expect(outReason(week([]).days[4]!, [3])).toBe("Eating out");
  });
});

describe("firstOpenStep", () => {
  const dinners = DATES.map((d) => slot(d, "dinner", "recipe", "Chili"));
  it("goes to breakfasts, then lunches, then the review", () => {
    expect(firstOpenStep(week(dinners))).toBe(7);
    const breakfasts = DATES.map((d) => slot(d, "breakfast", "recipe", "Oats"));
    expect(firstOpenStep(week([...dinners, ...breakfasts]))).toBe(8);
    const lunches = DATES.map((d) => slot(d, "lunch", "leftovers"));
    expect(firstOpenStep(week([...dinners, ...breakfasts, ...lunches]))).toBe(9);
  });
});

describe("BreakfastStep", () => {
  function show(slots: WeekSlot[]) {
    const on = { open: vi.fn(), make: vi.fn(), out: vi.fn() };
    renderAt(
      <BreakfastStep
        week={week(slots)}
        options={OPTIONS}
        outDays={[3]}
        busy={false}
        error={null}
        onOpen={on.open}
        onMake={on.make}
        onOut={on.out}
      />,
    );
    return on;
  }

  it("shows each morning with its time and Make or Out", async () => {
    const on = show([slot(DATES[1]!, "breakfast", "recipe", "Oats"), slot(DATES[3]!, "breakfast", "eat_out")]);
    expect(screen.getByRole("button", { name: "Mon breakfast: Oats. Change" })).toHaveTextContent("Made ahead");
    expect(screen.getByRole("button", { name: "Wed breakfast: Out. Change" })).toHaveTextContent("Usually out on Wednesday");

    const mon = screen.getByRole("radiogroup", { name: "Mon breakfast" });
    expect(screen.getAllByRole("radio", { name: "Make", checked: true })).toHaveLength(7 - 1);
    await userEvent.click(mon.querySelector('[role="radio"]:nth-child(2)')!);
    expect(on.out).toHaveBeenCalledWith(DATES[1]);

    const wed = screen.getByRole("radiogroup", { name: "Wed breakfast" });
    await userEvent.click(wed.querySelector('[role="radio"]:nth-child(1)')!);
    expect(on.make).toHaveBeenCalledWith(DATES[3]);

    await userEvent.click(screen.getByRole("button", { name: "Mon breakfast: Oats. Change" }));
    expect(on.open).toHaveBeenCalledWith(DATES[1]);
  });

  it("does nothing when the chosen answer is tapped again", async () => {
    const on = show([slot(DATES[1]!, "breakfast", "recipe", "Oats")]);
    const mon = screen.getByRole("radiogroup", { name: "Mon breakfast" });
    await userEvent.click(mon.querySelector('[role="radio"]:nth-child(1)')!);
    expect(on.make).not.toHaveBeenCalled();
  });
});
