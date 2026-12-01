import type { BreakfastOptions } from "../../../../shared/guidedDinners";
import type { WeekView } from "../../../../shared/planningApi";
import { StateMessage } from "../../components/ui";
import { cx } from "../../lib/cx";
import { dayName, slotTitle } from "../planning/format";
import { outReason, timeLabel } from "./breakfast";

export function BreakfastStep({
  week,
  options,
  outDays,
  busy,
  error,
  onOpen,
  onMake,
  onOut,
}: {
  week: WeekView;
  options: BreakfastOptions | undefined;
  outDays: number[];
  busy: boolean;
  error: string | null;
  onOpen: (date: string) => void;
  onMake: (date: string) => void;
  onOut: (date: string) => void;
}) {
  const byId = new Map([...(options?.weekday ?? []), ...(options?.weekend ?? [])].map((o) => [o.id, o]));
  if (busy && !week.slots.some((s) => s.meal === "breakfast")) return <StateMessage title="Picking breakfasts…" />;
  return (
    <div className="grid gap-3">
      {error && <p className="m-0 font-semibold text-danger">{error}</p>}
      <ul className="m-0 list-none rounded-card bg-surface p-0">
        {week.days.map((day) => {
          const slot = week.slots.find((s) => s.date === day.date && s.meal === "breakfast");
          const out = slot?.kind === "eat_out";
          const title = out ? "Out" : slot ? slotTitle(slot) : "Not planned";
          const option = slot?.recipeId ? byId.get(slot.recipeId) : undefined;
          const note = out ? outReason(day, outDays) : option ? timeLabel(option) : null;
          const weekend = day.weekday % 6 === 0;
          return (
            <li key={day.date} className="flex items-center gap-2 border-b border-border py-1.5 pr-3 pl-3 last:border-b-0">
              <span className={cx("w-9 shrink-0 font-bold", weekend && "text-muted")}>{dayName(day.date)}</span>
              <button
                type="button"
                onClick={() => onOpen(day.date)}
                aria-label={`${dayName(day.date)} breakfast: ${title}. Change`}
                className="pressable min-h-11 min-w-0 flex-1 bg-transparent py-1 text-left text-text"
              >
                <span className={cx("block leading-snug font-bold", out && "text-accent", !slot && "text-muted")}>{title}</span>
                {note && <span className="block text-sm leading-snug text-muted">{note}</span>}
              </button>
              <div role="radiogroup" aria-label={`${dayName(day.date)} breakfast`} className="flex shrink-0 rounded-full bg-bg p-0.5">
                {(["make", "out"] as const).map((a) => {
                  const on = a === "out" ? out : !out;
                  return (
                    <button
                      key={a}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      disabled={busy}
                      onClick={() => {
                        if (on) return;
                        if (a === "out") onOut(day.date);
                        else onMake(day.date);
                      }}
                      className={cx(
                        "pressable min-h-11 min-w-12 rounded-full px-2.5 text-sm font-bold",
                        on ? (a === "out" ? "bg-accent text-bg" : "bg-text text-bg") : "bg-transparent text-muted",
                      )}
                    >
                      {a === "make" ? "Make" : "Out"}
                    </button>
                  );
                })}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
