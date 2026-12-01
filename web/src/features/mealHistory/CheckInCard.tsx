import { Check, MoreHorizontal, ThumbsDown, ThumbsUp } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

import type { HistoryEntryWire } from "../../../../shared/mealHistory";
import { todayIn } from "../../../../shared/planningApi";
import { Button } from "../../components/ui";
import { MEAL_LABEL } from "../planning/format";
import { useLogMeal, usePending } from "./api";
import { EntryMenu } from "./EntryMenu";
import { EntryThumb } from "./EntryThumb";
import { EntryLink, EntryTitle } from "./EntryTitle";
import { confirmLabel, entryPlanned, entryTitle, STATUS } from "./format";

const SHOWN = 3;

const key = (e: { date: string; meal: string }) => `${e.date}|${e.meal}`;

// On the Week page: yesterday's and today's meals that are over. A planned
// meal already counts as eaten, so one tap ("Ate it") confirms it and asks
// for a thumbs up or down; the row ⋯ says it went differently. Hidden once
// everything is confirmed and rated.
export function CheckInCard() {
  const pending = usePending();
  const log = useLogMeal();
  // Rows answered on this visit stay put, showing what was saved.
  const [touched, setTouched] = useState<string[]>([]);
  const touch = (e: HistoryEntryWire) => setTouched((t) => (t.includes(key(e)) ? t : [...t, key(e)]));

  const [all, setAll] = useState(false);
  const rateable = (e: HistoryEntryWire) => (e.status === "eaten" || e.status === "swapped") && !!e.recipe && e.rating === null;
  // Unanswered meals, plus dinners still waiting for a thumbs up or down.
  const rows = (pending.data ?? []).filter(
    (e) => !e.confirmed || (e.meal === "dinner" && rateable(e)) || touched.includes(key(e)),
  );
  if (rows.length === 0) return null;
  const today = todayIn();
  const open = rows.filter((e) => !e.confirmed);
  const shown = all ? rows : rows.slice(0, SHOWN);
  // Confirmed rows drop out, except dinners, which stay to be rated.
  const confirmAll = () =>
    Promise.all(open.map((e) => log.mutateAsync({ date: e.date, meal: e.meal, status: e.status }))).catch(() => undefined);

  return (
    <section aria-labelledby="check-in-title" className="grid min-w-0 gap-2">
      <div className="flex items-center justify-between gap-2 px-1">
        <h2 id="check-in-title" className="m-0 font-body text-xs font-bold uppercase tracking-wider text-muted">
          How did it go?
        </h2>
        <Link to="/history" className="inline-flex min-h-11 items-center text-sm font-semibold text-primary">
          History
        </Link>
      </div>
      <ul className="m-0 grid min-w-0 list-none gap-2 p-0">
        {shown.map((e) => {
          const when = `${e.date === today ? "Today" : "Yesterday"} · ${MEAL_LABEL[e.meal]}`;
          const Status = STATUS[e.status];
          return (
            <li key={key(e)} className="grid min-w-0 gap-3 rounded-card bg-surface p-3 shadow-card">
              <EntryLink entry={e}>
                <EntryThumb entry={e} />
                <span className="min-w-0 flex-1">
                  <EntryTitle entry={e} />
                  <span className="block truncate text-sm text-muted">
                    {when}
                    {e.confirmed && e.status === "swapped" && ` · ${Status.label}`}
                    {entryPlanned(e) && ` · planned: ${entryPlanned(e)}`}
                  </span>
                </span>
              </EntryLink>
              {/* Footer: other answers on the left, the one-tap answer on the right. */}
              <div className="flex min-w-0 items-center justify-between gap-2 border-t border-border pt-2">
                <EntryMenu
                  entry={e}
                  onLogged={() => touch(e)}
                  trigger={
                    <>
                      <MoreHorizontal size={18} aria-hidden="true" /> More options
                    </>
                  }
                  triggerClassName="pressable inline-flex min-h-11 items-center gap-1.5 rounded-full bg-transparent px-2 text-sm font-semibold text-muted hover:bg-surface-2"
                />
                {!e.confirmed ? (
                  <Button
                    disabled={log.isPending}
                    aria-label={confirmLabel(e, today)}
                    onClick={() => log.mutate({ date: e.date, meal: e.meal, status: e.status }, { onSuccess: () => touch(e) })}
                  >
                    <Check size={18} aria-hidden="true" strokeWidth={2.5} />
                    {e.status === "eaten" ? "Ate it" : Status.label}
                  </Button>
                ) : rateable(e) ? (
                  <span className="flex shrink-0 items-center gap-2" role="group" aria-label={`Rate ${entryTitle(e)}`}>
                    {([-1, 1] as const).map((r) => {
                      const Icon = r === 1 ? ThumbsUp : ThumbsDown;
                      return (
                        <Button
                          key={r}
                          variant={r === 1 ? "primary" : "secondary"}
                          aria-label={r === 1 ? "Loved it" : "Not again"}
                          disabled={log.isPending}
                          onClick={() => log.mutate({ date: e.date, meal: e.meal, status: e.status, rating: r }, { onSuccess: () => touch(e) })}
                        >
                          <Icon size={18} aria-hidden="true" />
                        </Button>
                      );
                    })}
                  </span>
                ) : (
                  <span className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-accent" role="status">
                    {e.rating === 1 ? <ThumbsUp size={16} aria-hidden="true" /> : e.rating === -1 ? <ThumbsDown size={16} aria-hidden="true" /> : <Check size={16} aria-hidden="true" />}
                    Saved
                  </span>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      {(rows.length > shown.length || open.length > 1) && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          {rows.length > shown.length ? (
            <button type="button" onClick={() => setAll(true)} className="pressable inline-flex min-h-11 items-center bg-transparent p-0 text-sm font-semibold text-primary">
              {rows.length - shown.length} more
            </button>
          ) : (
            <span />
          )}
          {open.length > 1 && (
            <button
              type="button"
              onClick={confirmAll}
              disabled={log.isPending}
              className="pressable inline-flex min-h-11 items-center gap-1.5 bg-transparent p-0 text-sm font-semibold text-primary"
            >
              <Check size={16} aria-hidden="true" strokeWidth={2.5} /> All as planned
            </button>
          )}
        </div>
      )}
    </section>
  );
}
