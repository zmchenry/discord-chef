import { addDays, type WeekView } from "../../../../shared/planningApi";

export type Action = "plan" | "fillBL" | "review" | "shop";

export function primaryFor(week: WeekView, today: string): { primary: Action; open: number; openBL: number; openDinners: number } {
  const from = today < week.id ? week.id : today;
  const days = week.days.filter((d) => d.date >= from && d.date <= addDays(week.id, 6)).map((d) => d.date);
  const has = (date: string, dinner: boolean) => week.slots.filter((s) => s.date === date && (s.meal === "dinner") === dinner).length;
  const openDinners = days.filter((d) => has(d, true) === 0).length;
  const openBL = days.reduce((n, d) => n + 2 - has(d, false), 0);
  const open = openDinners + openBL;
  const primary: Action =
    openDinners > 0
      ? "plan"
      : openBL > 0
        ? "fillBL"
        : week.status === "draft" || week.changedSinceFinish
          ? "review"
          : "shop";
  return { open, openBL, openDinners, primary };
}
