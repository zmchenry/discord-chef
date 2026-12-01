import { addDays, HOME_TZ, wallTime, weekdayOf } from "../../../../shared/planning/calendar";
import { sundayOf, WEEKDAY_LONG, type WeekDay, type WeekView } from "../../../../shared/planningApi";
import type { HistoryEntryWire } from "../../../../shared/mealHistory";

export interface HouseholdClock {
  date: string;
  minutes: number;
}

export function householdClock(now = Date.now()): HouseholdClock {
  const w = wallTime(now, HOME_TZ);
  return { date: w.date, minutes: w.h * 60 + w.m };
}

export const LOG_FROM = 19 * 60 + 30;
export const DAY_STARTS = 4 * 60;

export interface TodayDay {
  date: string;
  evening: boolean;
  thisWeek: string;
  nextWeek: string;
}

export function todayAt(clock: HouseholdClock): TodayDay {
  const early = clock.minutes < DAY_STARTS;
  const date = early ? addDays(clock.date, -1) : clock.date;
  const thisWeek = sundayOf(date);
  return { date, evening: early || clock.minutes >= LOG_FROM, thisWeek, nextWeek: addDays(thisWeek, 7) };
}

export type Moment =
  | { kind: "plan"; weekId: string }
  | { kind: "review"; weekId: string }
  | { kind: "cook" }
  | { kind: "log" }
  | { kind: "done" };

export const hasDinner = (week: WeekView, date: string) => week.slots.some((s) => s.date === date && s.meal === "dinner");

export const openDinners = (week: WeekView, from = week.id) =>
  week.days.filter((d) => d.date >= from && !hasDinner(week, d.date)).map((d) => d.date);

export function answered(entries: HistoryEntryWire[], week: WeekView, date: string): boolean {
  return week.slots
    .filter((s) => s.date === date)
    .every((s) => entries.some((e) => e.date === date && e.meal === s.meal && e.confirmed));
}

export function momentAt({
  day,
  thisWeek,
  nextWeek,
  answered,
  reviewNext = false,
}: {
  day: TodayDay;
  thisWeek: WeekView;
  nextWeek: WeekView;
  answered: boolean;
  reviewNext?: boolean;
}): Moment {
  if (day.evening && !answered) return { kind: "log" };
  const weekend = [0, 6].includes(weekdayOf(day.date));
  if (weekend && openDinners(nextWeek).length > 0) return { kind: "plan", weekId: nextWeek.id };
  if (weekend && reviewNext) return { kind: "review", weekId: nextWeek.id };
  if (day.evening) return { kind: "done" };
  if (!hasDinner(thisWeek, day.date)) return { kind: "plan", weekId: thisWeek.id };
  return { kind: "cook" };
}

export const dinnerTheme = (d: WeekDay) => (d.theme?.meals.includes("dinner") ? d.theme.label : null);

export function nextPickLabel(week: WeekView, from: string): string {
  const date = openDinners(week, from)[0];
  const d = week.days.find((x) => x.date === date);
  if (!d) return "Plan dinners";
  return `Pick ${dinnerTheme(d) ?? WEEKDAY_LONG[d.weekday]}`;
}
