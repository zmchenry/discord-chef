import { describe, expect, it } from "vitest";

import { addDays, weekDates, type WeekView } from "../../../../shared/planningApi";
import type { HistoryEntryWire } from "../../../../shared/mealHistory";
import { answered, householdClock, momentAt, todayAt, type Moment } from "./moment";

const week = (id: string, dinners: string[] | "all" | "none"): WeekView => {
  const dates = weekDates(id);
  const filled = dinners === "all" ? dates : dinners === "none" ? [] : dinners;
  return {
    id,
    status: "draft",
    changedSinceFinish: false,
    days: dates.map((date, weekday) => ({ date, weekday, theme: null, constraints: [], events: [] })),
    slots: filled.map((date) => ({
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
    summary: { filled: filled.length, total: 21, estCostCents: null, shared: [] },
    calendar: "none",
    calendarFetchedAt: null,
    clashes: [],
  };
};

const SUN = "2026-11-29";
const NEXT = addDays(SUN, 7);
const day = (offset: number) => addDays(SUN, offset);
const at = (date: string, hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return { date, minutes: h! * 60 + m! };
};

type Row = [label: string, date: string, time: string, thisWeek: WeekView, nextWeek: WeekView, answered: boolean, expected: Moment];

const full = week(SUN, "all");
const lastSunOpen = week(SUN, weekDates(SUN).slice(1));
const satOpen = week(SUN, weekDates(SUN).slice(0, 6));
const wedOpen = week(SUN, weekDates(SUN).filter((d) => d !== day(3)));
const nextEmpty = week(NEXT, "none");
const nextFull = week(NEXT, "all");

const rows: Row[] = [
  ["Sunday afternoon, next week empty", day(0), "14:00", full, nextEmpty, true, { kind: "plan", weekId: NEXT }],
  ["Sunday afternoon, both weeks open: next week first", day(0), "14:00", week(SUN, "none"), nextEmpty, true, { kind: "plan", weekId: NEXT }],
  ["Sunday afternoon, next week full, tonight open", day(0), "14:00", lastSunOpen, nextFull, true, { kind: "plan", weekId: SUN }],
  ["Saturday morning, next week has one open day", day(6), "09:00", full, week(NEXT, weekDates(NEXT).slice(1)), true, { kind: "plan", weekId: NEXT }],
  ["Sunday, everything planned", day(0), "17:00", full, nextFull, true, { kind: "cook" }],
  ["Monday 17:00, only last Sunday is open", day(1), "17:00", lastSunOpen, nextEmpty, true, { kind: "cook" }],
  ["Wednesday 17:00, Saturday open: still cook", day(3), "17:00", satOpen, nextEmpty, true, { kind: "cook" }],
  ["Wednesday 17:00, tonight open", day(3), "17:00", wedOpen, nextEmpty, true, { kind: "plan", weekId: SUN }],
  ["Wednesday 08:00 is cook (tonight's dinner)", day(3), "08:00", full, nextEmpty, true, { kind: "cook" }],
  ["Wednesday 19:29 is still cook", day(3), "19:29", full, nextEmpty, false, { kind: "cook" }],
  ["Wednesday 19:30, unanswered", day(3), "19:30", full, nextEmpty, false, { kind: "log" }],
  ["Wednesday 20:40, unanswered", day(3), "20:40", full, nextEmpty, false, { kind: "log" }],
  ["Wednesday 20:40, answered", day(3), "20:40", full, nextEmpty, true, { kind: "done" }],
  ["Wednesday 20:40, answered, tonight was open: done, not plan", day(3), "20:40", wedOpen, nextEmpty, true, { kind: "done" }],
  ["Thursday 01:30, Wednesday unanswered", day(4), "01:30", full, nextEmpty, false, { kind: "log" }],
  ["Thursday 03:59, Wednesday answered", day(4), "03:59", full, nextEmpty, true, { kind: "done" }],
  ["Thursday 04:00 is a new day", day(4), "04:00", full, nextEmpty, false, { kind: "cook" }],
  ["Sunday 20:00, unanswered: log before plan", day(0), "20:00", full, nextEmpty, false, { kind: "log" }],
  ["Sunday 20:00, answered, next week empty: plan", day(0), "20:00", full, nextEmpty, true, { kind: "plan", weekId: NEXT }],
];

describe("momentAt", () => {
  it.each(rows)("%s", (_label, date, time, thisWeek, nextWeek, isAnswered, expected) => {
    const today = todayAt(at(date, time));
    const weeks = (id: string) => [thisWeek, nextWeek].find((w) => w.id === id) ?? week(id, "all");
    expect(momentAt({ day: today, thisWeek: weeks(today.thisWeek), nextWeek: weeks(today.nextWeek), answered: isAnswered })).toEqual(
      expected,
    );
  });
});

describe("the Review moment", () => {
  const moment = (date: string, time: string, thisWeek: WeekView, nextWeek: WeekView, reviewNext: boolean) => {
    const today = todayAt(at(date, time));
    return momentAt({ day: today, thisWeek, nextWeek, answered: true, reviewNext });
  };

  it("follows the dinners on the weekend, while the review is due", () => {
    expect(moment(day(0), "15:00", full, nextFull, true)).toEqual({ kind: "review", weekId: NEXT });
    expect(moment(day(6), "11:00", full, nextFull, true)).toEqual({ kind: "review", weekId: NEXT });
  });

  it("waits for the dinners to be picked", () => {
    expect(moment(day(0), "15:00", full, week(NEXT, weekDates(NEXT).slice(1)), true)).toEqual({ kind: "plan", weekId: NEXT });
  });

  it("is gone once reviewed, and never shows on a weekday", () => {
    expect(moment(day(0), "15:00", full, nextFull, false)).toEqual({ kind: "cook" });
    expect(moment(day(3), "15:00", full, nextFull, true)).toEqual({ kind: "cook" });
  });

  it("gives way to Log in the evening", () => {
    const today = todayAt(at(day(0), "20:00"));
    expect(momentAt({ day: today, thisWeek: full, nextWeek: nextFull, answered: false, reviewNext: true })).toEqual({ kind: "log" });
  });
});

describe("todayAt", () => {
  it("treats before 04:00 as the day before, in the evening", () => {
    expect(todayAt(at("2026-12-06", "01:00"))).toEqual({ date: "2026-12-05", evening: true, thisWeek: SUN, nextWeek: NEXT });
  });

  it("moves the week on Sunday at 04:00", () => {
    expect(todayAt(at("2026-12-06", "04:00"))).toMatchObject({ date: "2026-12-06", evening: false, thisWeek: NEXT });
  });
});

describe("householdClock", () => {
  it("reads the wall clock in New York, not UTC", () => {
    expect(householdClock(Date.parse("2026-12-03T01:40:00Z"))).toEqual({ date: "2026-12-02", minutes: 20 * 60 + 40 });
  });
});

describe("answered", () => {
  const wed = day(3);
  const entry = (date: string, meal: string, confirmed: boolean) => ({ date, meal, confirmed }) as HistoryEntryWire;
  const plan = week(SUN, [wed]);

  it("is true when every meal planned that day has a confirmed entry", () => {
    expect(answered([entry(wed, "dinner", true), entry(day(2), "dinner", false)], plan, wed)).toBe(true);
  });

  it("is false while a planned meal is unconfirmed or missing from the history", () => {
    expect(answered([entry(wed, "dinner", false)], plan, wed)).toBe(false);
    expect(answered([], plan, wed)).toBe(false);
  });

  it("is true with nothing planned that day", () => {
    expect(answered([], plan, day(4))).toBe(true);
  });
});
