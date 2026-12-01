import { useEffect, useState } from "react";

import { StateMessage } from "../../components/ui";
import { useGroceryReview } from "../groceryReview/api";
import { cardState, reviewDue } from "../groceryReview/logic";
import { usePending } from "../mealHistory/api";
import { useWeek } from "../planning/queries";
import { CookToday } from "./CookToday";
import { DoneToday, LogToday } from "./LogToday";
import { PlanToday } from "./PlanToday";
import { ReviewToday } from "./ReviewToday";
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
  const groceries = useGroceryReview(day.nextWeek, nextWeek.data);
  const [changing, setChanging] = useState<string | null>(null);

  const error = thisWeek.error ?? nextWeek.error ?? pending.error;
  if (error) return <StateMessage title="Couldn't load today">{error.message}</StateMessage>;
  if (!thisWeek.data || !nextWeek.data || !pending.data || groceries.isPending) return <StateMessage title="Loading today…" />;

  const moment = momentAt({
    day,
    thisWeek: thisWeek.data,
    nextWeek: nextWeek.data,
    answered: answered(pending.data, thisWeek.data, day.date),
    reviewNext: reviewDue(cardState(nextWeek.data, groceries.data, day.date)),
  });

  if (changing === day.date || moment.kind === "log")
    return (
      <LogToday
        key={day.date}
        date={day.date}
        week={thisWeek.data}
        entries={pending.data}
        onSaved={() => setChanging(null)}
      />
    );

  switch (moment.kind) {
    case "plan":
      return <PlanToday week={moment.weekId === day.thisWeek ? thisWeek.data : nextWeek.data} day={day} />;
    case "review":
      return <ReviewToday week={nextWeek.data} review={groceries.data!} day={day} />;
    case "cook":
      return <CookToday day={day} thisWeek={thisWeek.data} nextWeek={nextWeek.data} />;
    case "done":
      return <DoneToday date={day.date} weeks={[thisWeek.data, nextWeek.data]} onChange={() => setChanging(day.date)} />;
  }
}
