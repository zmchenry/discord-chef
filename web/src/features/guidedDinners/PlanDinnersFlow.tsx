import { Shuffle } from "lucide-react";
import { Fragment, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import type { Meal } from "../../../../shared/schema";
import { WEEKDAY_LONG, WEEKDAY_SHORT, type WeekDay, type WeekView } from "../../../../shared/planningApi";
import { MultiStepModal, type ModalStep } from "../../components/Modal";
import { ReasonText } from "../../components/ReasonText";
import { StateMessage } from "../../components/ui";
import { money, shortDate } from "../planning/format";
import { useSlotMutation, useWeek } from "../planning/queries";
import { SlotSheet } from "../planning/SlotSheet";
import { useBreakfastLunchSettings, useBreakfastOptions, useFillBreakfastLunch, useLastFill } from "./api";
import { BreakfastDaySheet } from "./BreakfastDaySheet";
import { BreakfastStep } from "./BreakfastStep";
import { DayStep } from "./DayStep";
import { startStep } from "./logic";
import { MealGrid } from "./MealGrid";

// "Plan dinners": a step per day (Sun to Sat) to pick dinners by hand, then
// breakfasts and lunches filled by the household rules, a step each, then a review.
// Every pick is saved as it's made, so closing midway keeps progress, and it
// reopens at the first day without a dinner.
export function PlanDinnersFlow({ weekId, startDate, onClose }: { weekId: string; startDate?: string; onClose: () => void }) {
  const week = useWeek(weekId).data;
  const slotMutation = useSlotMutation(weekId);
  const fill = useFillBreakfastLunch(weekId);
  const lastFill = useLastFill(weekId).data ?? null;
  const navigate = useNavigate();
  const [editing, setEditing] = useState<{ date: string; meal: Meal } | null>(null);
  const [breakfastDay, setBreakfastDay] = useState<string | null>(null);
  const breakfastOptions = useBreakfastOptions(weekId).data;
  const outDays = useBreakfastLunchSettings().data?.outDays ?? [];
  // Decided once when the flow opens.
  const [initialStep] = useState(() => (week ? startStep(week, startDate) : 0));

  // Fill breakfasts and lunches the first time the breakfast step shows.
  const filledOnce = useRef(false);
  const onBL = () => {
    if (filledOnce.current) return;
    filledOnce.current = true;
    fill.mutate({});
  };

  if (!week) return null;
  const dinnerOf = (date: string) => week.slots.find((s) => s.date === date && s.meal === "dinner");

  const daySteps: ModalStep[] = week.days.map((day) => ({
    id: day.date,
    label: WEEKDAY_SHORT[day.weekday]!,
    title: `${WEEKDAY_LONG[day.weekday]} dinner`,
    description: <DayDescription day={day} />,
    primary: { label: dinnerOf(day.date) ? "Next" : "Skip for now" },
    render: () => (
      <DayStep
        key={day.date}
        weekId={weekId}
        day={day}
        slot={dinnerOf(day.date)}
        error={slotMutation.isError ? `Couldn't save that: ${slotMutation.error.message}` : null}
        onPick={(set, recipe) => slotMutation.mutate([{ date: day.date, meal: "dinner", set, recipe }])}
      />
    ),
  }));

  const steps: ModalStep[] = [
    ...daySteps,
    {
      id: "breakfast",
      label: "Breakfast",
      title: "Breakfasts",
      description: "Quick ones on weekdays, the slow ones on the weekend. Tap a name to change it.",
      additional: [{ label: "Shuffle", icon: Shuffle, onClick: async () => void (await fill.mutateAsync({ shuffle: true })) }],
      render: () => (
        <FillOnShow onShow={onBL}>
          <BreakfastStep
            week={week}
            options={breakfastOptions}
            outDays={outDays}
            busy={fill.isPending}
            error={fill.error?.message ?? (slotMutation.isError ? `Couldn't save that: ${slotMutation.error.message}` : null)}
            onOpen={setBreakfastDay}
            onMake={(date) => fill.mutate({ make: date })}
            onOut={(date) => slotMutation.mutate([{ date, meal: "breakfast", set: { kind: "eat_out", recipeId: null } }])}
          />
        </FillOnShow>
      ),
    },
    {
      id: "lunch",
      label: "Lunch",
      title: "Lunches",
      description: "Leftovers after a big dinner, otherwise a staple. Tap one to change it.",
      render: () => (
        <FillOnShow onShow={onBL}>
          <LunchBody
            week={week}
            busy={fill.isPending}
            error={fill.error?.message ?? null}
            leftoversFrom={lastFill?.leftoversFrom ?? {}}
            onOpen={(date) => setEditing({ date, meal: "lunch" })}
          />
        </FillOnShow>
      ),
    },
    {
      id: "review",
      label: "Review",
      title: "Your week",
      description: `${shortDate(week.id)} – ${shortDate(week.days[6]!.date)}`,
      render: () => <ReviewBody week={week} leftoversFrom={lastFill?.leftoversFrom ?? {}} />,
    },
  ];

  return (
    <>
      <MultiStepModal
        open
        onClose={onClose}
        steps={steps}
        initialStep={initialStep}
        finishLabel={week.status === "planned" ? "Done" : "Review groceries"}
        onFinish={() => {
          onClose();
          if (week.status === "draft") navigate(`/week?week=${weekId}&review=1`);
        }}
      />
      {breakfastDay && (
        <BreakfastDaySheet
          week={week}
          date={breakfastDay}
          options={breakfastOptions}
          onPick={(o) => {
            slotMutation.mutate([
              {
                date: breakfastDay,
                meal: "breakfast",
                set: { kind: "recipe", recipeId: o.id },
                recipe: { id: o.id, title: o.title, icon: o.icon, totalMinutes: o.minutes },
              },
            ]);
            setBreakfastDay(null);
          }}
          onMore={() => {
            setEditing({ date: breakfastDay, meal: "breakfast" });
            setBreakfastDay(null);
          }}
          onClose={() => setBreakfastDay(null)}
        />
      )}
      {editing && (
        <SlotSheet
          weekId={weekId}
          day={week.days.find((d) => d.date === editing.date)!}
          days={week.days}
          meal={editing.meal}
          slot={week.slots.find((s) => s.date === editing.date && s.meal === editing.meal)}
          makeRecipe={false}
          onApply={(changes) => slotMutation.mutate(changes)}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}

// "Taco Tuesday · Soccer 5:30–7 → 25 min or less". Without dinner
// constraints, the day's events instead.
function DayDescription({ day }: { day: WeekDay }) {
  const parts: string[] = [];
  if (day.theme?.meals.includes("dinner")) parts.push(day.theme.label);
  const constraints = day.constraints.filter((c) => c.meals.includes("dinner"));
  if (constraints.length) parts.push(...constraints.map((c) => c.reason));
  else parts.push(...day.events.slice(0, 2).map((e) => (e.allDay ? e.title : `${e.title} ${e.time}`)));
  if (parts.length === 0) return <>{shortDate(day.date)} · No theme or plans</>;
  return (
    <span className="inline-flex flex-wrap items-center gap-x-1">
      {parts.map((p, i) => (
        <Fragment key={i}>
          {i > 0 && <span aria-hidden="true">·</span>}
          <ReasonText text={p} />
        </Fragment>
      ))}
    </span>
  );
}

function FillOnShow({ onShow, children }: { onShow: () => void; children: React.ReactNode }) {
  useEffect(onShow, [onShow]);
  return <>{children}</>;
}

function LunchBody({
  week,
  busy,
  error,
  leftoversFrom,
  onOpen,
}: {
  week: WeekView;
  busy: boolean;
  error: string | null;
  leftoversFrom: Record<string, string>;
  onOpen: (date: string) => void;
}) {
  return (
    <div className="grid gap-3">
      {error && <p className="m-0 font-semibold text-danger">{error}</p>}
      {busy && !week.slots.some((s) => s.meal === "lunch") ? (
        <StateMessage title="Filling lunches…" />
      ) : (
        <MealGrid week={week} meals={["lunch"]} leftoversFrom={leftoversFrom} onOpen={(date) => onOpen(date)} />
      )}
    </div>
  );
}

function ReviewBody({ week, leftoversFrom }: { week: WeekView; leftoversFrom: Record<string, string> }) {
  const { filled, total, shared, estCostCents } = week.summary;
  return (
    <div className="grid gap-3">
      <p className="m-0 text-sm text-muted">
        {filled} of {total} meals planned · {shared.length} shared ingredient{shared.length === 1 ? "" : "s"}
        {estCostCents !== null && ` · ${money(estCostCents)} est.`}
      </p>
      <MealGrid week={week} meals={["breakfast", "lunch", "dinner"]} leftoversFrom={leftoversFrom} />
      {shared.length > 0 && (
        <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0" aria-label="Shared ingredients">
          {shared.slice(0, 8).map((s) => (
            <li key={s.ingredientId} className="rounded-full bg-accent-soft px-2.5 py-1 text-sm font-semibold text-accent">
              {s.name} ×{s.uses}
            </li>
          ))}
        </ul>
      )}
      <p className="m-0 text-sm text-muted">Finishing builds the shopping list and lets everyone know.</p>
    </div>
  );
}
