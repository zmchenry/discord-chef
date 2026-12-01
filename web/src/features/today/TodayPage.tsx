import { useEffect, useState } from "react";

import { StateMessage } from "../../components/ui";
import { usePending } from "../mealHistory/api";
import { useWeek } from "../planning/queries";
import { CookToday } from "./CookToday";
import { PlanToday } from "./PlanToday";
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
    answered: answered(pending.data, thisWeek.data, day.date),
  });

  switch (moment.kind) {
    case "plan":
      return <PlanToday week={moment.weekId === day.thisWeek ? thisWeek.data : nextWeek.data} day={day} />;
    case "cook":
      return <CookToday day={day} thisWeek={thisWeek.data} nextWeek={nextWeek.data} />;
    default:
      return <p className="px-4">{moment.kind}</p>;
  }
}
