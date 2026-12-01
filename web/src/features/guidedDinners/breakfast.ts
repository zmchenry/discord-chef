import type { BreakfastOption, BreakfastOptions } from "../../../../shared/guidedDinners";
import { isWeekend } from "../../../../shared/planning/breakfastLunch";
import { WEEKDAY_LONG, weekdayOf, type WeekDay, type WeekView } from "../../../../shared/planningApi";
import { shortDate } from "../planning/format";

export const timeLabel = (o: Pick<BreakfastOption, "minutes" | "makeAhead">): string | null =>
  o.makeAhead ? "Made ahead" : o.minutes ? `${o.minutes} min` : null;

export interface DayOption {
  option: BreakfastOption;
  usedOn: string | null;
}

export function dayOptions(options: BreakfastOptions, week: WeekView, date: string): DayOption[] {
  const list = isWeekend(date) && options.weekend.length ? options.weekend : options.weekday.length ? options.weekday : options.weekend;
  const usedOn = (id: string) =>
    week.slots.find((s) => s.meal === "breakfast" && s.date !== date && s.kind === "recipe" && s.recipeId === id)?.date ?? null;
  return list
    .map((option, i) => ({ option, usedOn: usedOn(option.id), i }))
    .sort(
      (a, b) =>
        Number(a.usedOn !== null) - Number(b.usedOn !== null) ||
        (a.option.lastHad ?? "").localeCompare(b.option.lastHad ?? "") ||
        a.i - b.i,
    )
    .map(({ option, usedOn }) => ({ option, usedOn }));
}

export function optionNote({ option, usedOn }: DayOption): string {
  const time = timeLabel(option);
  const when = usedOn
    ? `${WEEKDAY_LONG[weekdayOf(usedOn)]} this week`
    : option.lastHad
      ? `last had ${shortDate(option.lastHad)}`
      : "never planned";
  return usedOn || !time ? when : `${time} · ${when}`;
}

export function outReason(day: WeekDay, outDays: number[]): string {
  const calendar = day.constraints.find((c) => c.kind === "eat_out" && c.meals.includes("breakfast"));
  if (calendar) return calendar.reason;
  if (outDays.includes(day.weekday)) return `Usually out on ${WEEKDAY_LONG[day.weekday]}`;
  return "Eating out";
}
