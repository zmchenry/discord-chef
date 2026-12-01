import { useId, useState } from "react";

import type { HistoryEntryWire } from "../../../../shared/mealHistory";
import { sundayOf, WEEKDAY_LONG, weekdayOf, type WeekView } from "../../../../shared/planningApi";
import { Button, Card } from "../../components/ui";
import { cx } from "../../lib/cx";
import { useFoodMe, useSetFoodMe } from "../foodLog/api";
import { fmt } from "../nutrition/format";
import { useWeekNutrition } from "../nutrition/api";
import { MEAL_LABEL, slotTitle } from "../planning/format";
import { useSaveToday } from "./api";
import { alreadySaved, initialRows, plannedOut, rateable, type Answer, type LogRow } from "./log";
import { TodayHeader } from "./TodayHeader";
import { tomorrowLine } from "./tonight";

const ANSWERS: Answer[] = ["planned", "out", "other"];

export function LogToday({
  date,
  week,
  entries,
  onSaved,
}: {
  date: string;
  week: WeekView;
  entries: HistoryEntryWire[];
  onSaved?: () => void;
}) {
  const [rows, setRows] = useState(() => initialRows(week.slots, entries, date));
  const [extra, setExtra] = useState("");
  const [saved] = useState(() => alreadySaved(rows));
  const save = useSaveToday(date, saved);
  const me = useFoodMe();
  const setMe = useSetFoodMe();
  const person = me.data?.person ?? null;
  const extraId = useId();
  const update = (meal: LogRow["meal"], change: Partial<LogRow>) =>
    setRows((rs) => rs.map((r) => (r.meal === meal ? { ...r, ...change } : r)));

  return (
    <>
      <TodayHeader eyebrow={WEEKDAY_LONG[weekdayOf(date)]} title="How did today go?" />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 px-4">
        {me.isSuccess && !person && (extra.trim() || rows.some((r) => r.answer !== "planned" && r.text.trim())) && (
          <div className="grid gap-2">
            <p className="m-0 text-sm font-semibold">Which one are you? Chef remembers it.</p>
            <div role="group" aria-label="I am" className="flex flex-wrap gap-1.5">
              {me.data.people.map((p) => (
                <Button key={p} variant="secondary" onClick={() => setMe.mutate(p)}>
                  I'm {p}
                </Button>
              ))}
            </div>
          </div>
        )}
        <Card className="divide-y divide-border px-3">
          {rows.map((row) => (
            <MealRow key={row.meal} row={row} onChange={(c) => update(row.meal, c)} />
          ))}
        </Card>
        <div className="grid gap-1">
          <label htmlFor={extraId} className="text-sm font-semibold text-muted">
            Anything else?
          </label>
          <input
            id={extraId}
            value={extra}
            onChange={(e) => setExtra(e.target.value)}
            placeholder="2 beers, a bowl of ice cream"
            className="block min-h-11 w-full rounded-sm border border-border bg-surface px-3 py-2 text-base text-text placeholder:text-muted"
          />
        </div>
        {save.isError && (
          <p className="m-0 text-sm font-semibold text-danger" role="alert">
            {save.error.message}
          </p>
        )}
        <Button
          className="w-full"
          disabled={save.isPending}
          onClick={() => save.mutate({ rows, extra, person }, { onSuccess: () => onSaved?.() })}
        >
          {save.isPending ? "Saving…" : save.isError ? "Try again" : "Save today"}
        </Button>
      </div>
    </>
  );
}

function MealRow({ row, onChange }: { row: LogRow; onChange: (change: Partial<LogRow>) => void }) {
  const textId = useId();
  const planned = row.slot ? slotTitle(row.slot) : null;
  const title = row.answer === "out" ? "Ate out" : row.answer === "other" ? "Something else" : (planned ?? "Nothing planned");
  const label = MEAL_LABEL[row.meal];
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-2 py-3">
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <p className="m-0 truncate text-xs text-muted">
            {label}
            {planned && row.answer !== "planned" && ` · planned ${planned}`}
          </p>
          <p className="m-0 truncate font-semibold">{title}</p>
        </div>
        <div role="radiogroup" aria-label={label} className="flex shrink-0 rounded-full bg-surface-2 p-0.5">
          {ANSWERS.map((a) => (
            <button
              key={a}
              type="button"
              role="radio"
              aria-checked={row.answer === a}
              onClick={() => onChange({ answer: a })}
              className={cx(
                "pressable min-h-11 min-w-11 rounded-full px-2 text-xs font-bold",
                row.answer === a ? "bg-text text-bg" : "bg-transparent text-muted",
              )}
            >
              {a === "planned" ? (row.slot ? "Planned" : "None") : a === "out" ? "Out" : "Other"}
            </button>
          ))}
        </div>
      </div>
      {(row.answer !== "planned" || plannedOut(row)) && (
        <>
          <label htmlFor={textId} className="sr-only">
            {row.answer === "other" ? `What you had for ${label.toLowerCase()} instead` : `What you had out for ${label.toLowerCase()}`}
          </label>
          <input
            id={textId}
            value={row.text}
            onChange={(e) => onChange({ text: e.target.value })}
            placeholder={row.answer === "other" ? "What did you have instead?" : "What did you have? (optional)"}
            className="block min-h-11 w-full rounded-sm border border-border bg-surface-2 px-3 py-2 text-base text-text placeholder:text-muted"
          />
        </>
      )}
      {rateable(row) && (
        <div role="group" aria-label={`Rate ${planned}`} className="flex gap-2">
          {([1, -1] as const).map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={row.rating === r}
              onClick={() => onChange({ rating: row.rating === r ? null : r })}
              className={cx(
                "pressable min-h-11 rounded-full px-3 text-sm font-semibold",
                row.rating === r
                  ? r === 1
                    ? "bg-accent-soft text-accent shadow-[inset_0_0_0_1.5px_currentColor]"
                    : "bg-surface-2 text-text shadow-[inset_0_0_0_1.5px_currentColor]"
                  : "bg-transparent text-muted shadow-[inset_0_0_0_1px_var(--color-border)]",
              )}
            >
              {r === 1 ? "Make again" : "Not again"}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function DoneToday({ date, weeks, onChange }: { date: string; weeks: WeekView[]; onChange: () => void }) {
  return (
    <>
      <TodayHeader eyebrow={WEEKDAY_LONG[weekdayOf(date)]} title="Today's logged" />
      <div className="grid gap-1 px-4">
        <CalorieLine date={date} />
        <div className="flex min-h-11 items-center justify-between gap-3 text-sm">
          <span className="text-muted">Tomorrow</span>
          <span className="min-w-0 truncate text-right font-semibold">{tomorrowLine(weeks, date)}</span>
        </div>
        <button type="button" onClick={onChange} className="pressable min-h-11 justify-self-start bg-transparent px-0 text-sm font-semibold text-primary">
          Change today
        </button>
      </div>
    </>
  );
}

function CalorieLine({ date }: { date: string }) {
  const me = useFoodMe();
  const q = useWeekNutrition(sundayOf(date));
  const person = me.data?.person;
  const totals = person ? q.data?.days.find((d) => d.date === date)?.people[person]?.totals : undefined;
  if (!totals) return null;
  return (
    <div className="flex min-h-11 items-center justify-between gap-3 text-sm">
      <span className="text-muted">Your day so far</span>
      <span className="font-semibold tabular-nums">about {fmt(totals.kcal)} kcal</span>
    </div>
  );
}
