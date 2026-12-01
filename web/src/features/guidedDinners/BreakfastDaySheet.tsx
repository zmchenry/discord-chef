import { X } from "lucide-react";
import { useId } from "react";

import type { BreakfastOption, BreakfastOptions } from "../../../../shared/guidedDinners";
import { WEEKDAY_LONG, weekdayOf, type WeekView } from "../../../../shared/planningApi";
import { Sheet } from "../../components/Sheet";
import { StateMessage } from "../../components/ui";
import { cx } from "../../lib/cx";
import { dayOptions, optionNote } from "./breakfast";

export function BreakfastDaySheet({
  week,
  date,
  options,
  onPick,
  onMore,
  onClose,
}: {
  week: WeekView;
  date: string;
  options: BreakfastOptions | undefined;
  onPick: (option: BreakfastOption) => void;
  onMore: () => void;
  onClose: () => void;
}) {
  const titleId = useId();
  const weekend = weekdayOf(date) % 6 === 0;
  const current = week.slots.find((s) => s.date === date && s.meal === "breakfast");
  const rows = options ? dayOptions(options, week, date) : null;
  return (
    <Sheet labelledBy={titleId} onClose={onClose}>
      <div className="flex items-start gap-2 px-4 pt-3">
        <div className="min-w-0 flex-1">
          <h2 id={titleId} className="m-0 text-2xl">
            {WEEKDAY_LONG[weekdayOf(date)]} breakfast
          </h2>
          <p className="m-0 text-sm text-muted">{weekend ? "Weekend" : "Weekday"} breakfasts. Made longest ago first.</p>
        </div>
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="pressable grid size-11 shrink-0 place-items-center rounded-full bg-transparent text-text"
        >
          <X size={22} />
        </button>
      </div>
      <div className="overflow-y-auto px-4 pt-2 pb-6">
        {!rows ? (
          <StateMessage title="Loading…" />
        ) : (
          <ul className="m-0 list-none p-0">
            {rows.map((row) => {
              const on = current?.kind === "recipe" && current.recipeId === row.option.id;
              return (
                <li key={row.option.id} className="border-b border-border last:border-b-0">
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => onPick(row.option)}
                    className="pressable flex min-h-14 w-full items-center gap-3 bg-transparent px-1 py-2 text-left text-text"
                  >
                    <span
                      aria-hidden="true"
                      className={cx("size-5 shrink-0 rounded-full border-2", on ? "border-[6px] border-primary" : "border-border")}
                    />
                    <span className="min-w-0 flex-1">
                      <span className={cx("block font-bold", row.usedOn && "text-muted")}>{row.option.title}</span>
                      <span className="block text-sm text-muted">{optionNote(row)}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        <button type="button" onClick={onMore} className="pressable mt-2 min-h-11 bg-transparent px-1 font-bold text-accent">
          Something else…
        </button>
      </div>
    </Sheet>
  );
}
