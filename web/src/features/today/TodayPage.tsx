import { Ellipsis } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";

import { StateMessage } from "../../components/ui";
import { usePending } from "../mealHistory/api";
import { useWeek } from "../planning/queries";
import { answered, householdClock, momentAt, todayAt, type HouseholdClock } from "./moment";

function useHouseholdClock(): HouseholdClock {
  const [clock, setClock] = useState(householdClock);
  useEffect(() => {
    const tick = () => setClock((c) => {
      const next = householdClock();
      return next.date === c.date && next.minutes === c.minutes ? c : next;
    });
    const id = window.setInterval(tick, 60_000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);
  return clock;
}

export function TodayPage() {
  const day = todayAt(useHouseholdClock());
  const thisWeek = useWeek(day.thisWeek);
  const nextWeek = useWeek(day.nextWeek);
  const pending = usePending();

  const error = thisWeek.error ?? nextWeek.error ?? pending.error;
  if (error) return <StateMessage title="Couldn't load today">{error.message}</StateMessage>;
  if (!thisWeek.data || !nextWeek.data || !pending.data) return <StateMessage title="Loading today…" />;

  const moment = momentAt({
    day,
    thisWeek: thisWeek.data,
    nextWeek: nextWeek.data,
    answered: answered(pending.data, day.date),
  });

  return <p className="px-4">{moment.kind}</p>;
}

export function TodayHeader({ eyebrow, title, children }: { eyebrow: ReactNode; title: ReactNode; children?: ReactNode }) {
  return (
    <header className="grid gap-1 px-4 pb-3 pt-4">
      <div className="flex items-center justify-between gap-2">
        <p className="m-0 min-w-0 truncate text-sm font-semibold text-muted">{eyebrow}</p>
        <Link
          to="/more"
          aria-label="More"
          className="pressable -my-2 -mr-2 grid size-11 shrink-0 place-items-center rounded-full text-text hover:bg-surface-2"
        >
          <Ellipsis size={22} aria-hidden="true" />
        </Link>
      </div>
      <h1 className="m-0 text-3xl leading-tight">{title}</h1>
      {children}
    </header>
  );
}
