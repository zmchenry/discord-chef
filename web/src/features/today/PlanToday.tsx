import { Check } from "lucide-react";
import { useState } from "react";

import { addDays, WEEKDAY_LONG, weekdayOf, type WeekView } from "../../../../shared/planningApi";
import { Button, Card } from "../../components/ui";
import { cx } from "../../lib/cx";
import { PlanDinnersFlow } from "../guidedDinners/PlanDinnersFlow";
import { dayName, shortDate, slotTitle } from "../planning/format";
import { dinnerTheme, hasDinner, nextPickLabel, openDinners, type TodayDay } from "./moment";
import { TodayHeader } from "./TodayHeader";

export function PlanToday({ week, day }: { week: WeekView; day: TodayDay }) {
  const [flowAt, setFlowAt] = useState<string | null>(null);
  const from = week.id > day.date ? week.id : day.date;
  const picked = week.days.filter((d) => hasDinner(week, d.date)).length;
  const next = openDinners(week, from)[0];

  return (
    <>
      <TodayHeader eyebrow={WEEKDAY_LONG[weekdayOf(day.date)]} title={week.id === day.thisWeek ? "Plan this week" : "Plan next week"}>
        <p className="m-0 text-sm text-muted">
          {shortDate(week.id)} – {shortDate(addDays(week.id, 6))} · {picked} of 7 dinners picked
        </p>
      </TodayHeader>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 px-4">
        <Card className="overflow-hidden">
          <ul className="m-0 grid list-none divide-y divide-border p-0" aria-label="Dinners">
            {week.days.map((d) => {
              const slot = week.slots.find((s) => s.date === d.date && s.meal === "dinner");
              const past = d.date < from;
              const theme = dinnerTheme(d);
              const title = slot ? slotTitle(slot) : "Not picked";
              return (
                <li key={d.date}>
                  <button
                    type="button"
                    disabled={past}
                    onClick={() => setFlowAt(d.date)}
                    aria-label={`${WEEKDAY_LONG[d.weekday]}: ${title}${theme ? `, ${theme}` : ""}${slot ? "" : ". Pick"}`}
                    className={cx(
                      "pressable flex min-h-14 w-full items-center gap-3 bg-transparent px-3 py-2 text-left text-text",
                      past && "opacity-50",
                    )}
                  >
                    <span className="w-9 shrink-0 text-sm font-semibold text-muted">{dayName(d.date)}</span>
                    <span className="min-w-0 flex-1">
                      <span className={cx("block truncate font-semibold", !slot && "text-muted")}>{title}</span>
                      {theme && <span className="block truncate text-xs text-muted">{theme}</span>}
                    </span>
                    {slot ? (
                      <span className="grid size-6 shrink-0 place-items-center rounded-full bg-accent-soft text-accent" aria-hidden="true">
                        <Check size={14} strokeWidth={3} />
                      </span>
                    ) : (
                      !past && (
                        <span
                          aria-hidden="true"
                          className={cx(
                            "shrink-0 rounded-full px-3 py-1 text-sm font-bold",
                            d.date === next ? "bg-primary text-on-primary" : "text-primary shadow-[inset_0_0_0_1.5px_currentColor]",
                          )}
                        >
                          Pick
                        </span>
                      )
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>
        <p className="m-0 text-sm text-muted">Breakfasts and lunches come after the dinners.</p>
        <Button className="w-full" onClick={() => setFlowAt(next ?? from)}>
          {nextPickLabel(week, from)}
        </Button>
      </div>
      {flowAt && <PlanDinnersFlow weekId={week.id} startDate={flowAt} onClose={() => setFlowAt(null)} />}
    </>
  );
}
