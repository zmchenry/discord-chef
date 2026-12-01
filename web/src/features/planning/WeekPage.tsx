import { ClipboardCheck, CookingPot, Coffee, RotateCcw, ShoppingBasket } from "lucide-react";
import { useCallback, useState, type ReactNode } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import type { Meal } from "../../../../shared/schema";
import { addDays, sundayOf, todayIn, weekIdSchema, type WeekView } from "../../../../shared/planningApi";
import { OverflowMenu, type MenuItem } from "../../components/OverflowMenu";
import { Button, PageHeader, StateMessage } from "../../components/ui";
import { cx } from "../../lib/cx";
import { ClashBanner } from "../calendarRefresh/ClashBanner";
import { useFillBreakfastLunch } from "../guidedDinners/api";
import { PlanDinnersFlow } from "../guidedDinners/PlanDinnersFlow";
import { DayCard } from "./DayCard";
import { shortDate } from "./format";
import { primaryFor, type Action } from "./primary";
import { ReviewView } from "./ReviewView";
import { useReplan, useSlotMutation, useWeek, type SlotChange } from "./queries";
import { ReplanDialog } from "./ReplanDialog";
import { SlotSheet } from "./SlotSheet";

export function WeekPage() {
  const thisWeek = sundayOf(todayIn());
  const nextWeek = addDays(thisWeek, 7);
  const [params, setParams] = useSearchParams();
  // ?start= is what push notifications link to.
  const requested = params.get("week") ?? params.get("start");
  const weekId = requested && weekIdSchema.safeParse(requested).success ? requested : thisWeek;

  const week = useWeek(weekId);
  const [open, setOpen] = useState<{ date: string; meal: Meal } | null>(null);
  const [reviewing, setReviewing] = useState(false);
  const slotMutation = useSlotMutation(weekId);
  const replan = useReplan(weekId);
  const [replanOpen, setReplanOpen] = useState(false);
  const [planning, setPlanning] = useState(false);
  const fillBL = useFillBreakfastLunch(weekId);
  const closeReplan = useCallback(() => setReplanOpen(false), []);
  const apply = useCallback((changes: SlotChange[]) => slotMutation.mutate(changes), [slotMutation]);
  const close = useCallback(() => setOpen(null), []);
  const navigate = useNavigate();
  const plan = week.data ? primaryFor(week.data, todayIn()) : null;

  const run = (a: Action) =>
    a === "plan"
      ? setPlanning(true)
      : a === "fillBL"
        ? fillBL.mutate(false)
        : a === "review"
          ? setReviewing(true)
          : navigate(`/shop?week=${weekId}`);
  const menu: MenuItem[] = [];
  if (week.data && plan) {
    const { status, changedSinceFinish, summary } = week.data;
    if (plan.primary !== "plan" && plan.openDinners > 0) menu.push({ label: "Plan dinners", icon: CookingPot, onSelect: () => run("plan") });
    if (plan.primary !== "fillBL" && plan.openBL > 0)
      menu.push({ label: "Fill breakfasts & lunches", icon: Coffee, onSelect: () => run("fillBL"), disabled: fillBL.isPending });
    if (summary.filled > 0)
      menu.push({ label: "Replan week", icon: RotateCcw, onSelect: () => setReplanOpen(true), disabled: replan.isPending });
    if (plan.primary !== "review" && summary.filled > 0 && (status === "draft" || changedSinceFinish))
      menu.push({ label: status === "planned" ? "Save changes" : "Finish week", icon: ClipboardCheck, onSelect: () => run("review") });
    if (plan.primary !== "shop" && status === "planned")
      menu.push({ label: "Shopping list", icon: ShoppingBasket, onSelect: () => run("shop") });
  }

  const choose = (id: string) => {
    setReviewing(false);
    setParams(id === thisWeek ? {} : { week: id }, { replace: true });
  };

  if (reviewing && week.data) {
    return <ReviewView week={week.data} onBack={() => setReviewing(false)} />;
  }

  const primaryButton = (
            plan && (
              <Button
                className="w-full lg:w-auto lg:px-6"
                onClick={() => run(plan.primary)}
                disabled={plan.primary === "fillBL" && fillBL.isPending}
              >
                {plan.primary === "plan" ? (
                  <>
                    <CookingPot size={18} aria-hidden="true" />
                    Plan dinners
                  </>
                ) : plan.primary === "fillBL" ? (
                  <>
                    <Coffee size={18} aria-hidden="true" />
                    {fillBL.isPending ? "Filling…" : "Fill breakfasts & lunches"}
                  </>
                ) : plan.primary === "review" ? (
                  week.data?.status === "planned" ? "Save changes" : "Finish week"
                ) : (
                  <>
                    <ShoppingBasket size={18} aria-hidden="true" />
                    Shopping list
                  </>
                )}
              </Button>
            )
  );

  return (
    <>
      <PageHeader
        title={weekId === nextWeek ? "Next week" : weekId === thisWeek ? "This week" : `Week of ${shortDate(weekId)}`}
        action={
          <div className="flex items-center gap-2">
            {/* Desktop: the primary action lives in the header; phones use the sticky bar. */}
            {primaryButton && <div className="hidden lg:block">{primaryButton}</div>}
            {menu.length > 0 && <OverflowMenu items={menu} title="Week" />}
          </div>
        }
      />
      <div className="px-4 pb-3">
        <div role="group" aria-label="Week" className="grid grid-cols-2 gap-1 rounded-full bg-surface-2 p-1 lg:max-w-md">
          {[
            { id: thisWeek, label: "This week" },
            { id: nextWeek, label: "Next week" },
          ].map((w) => (
            <button
              key={w.id}
              type="button"
              aria-pressed={weekId === w.id}
              onClick={() => choose(w.id)}
              className={cx(
                "pressable min-h-11 rounded-full text-sm font-bold",
                weekId === w.id ? "bg-surface text-text shadow-card" : "bg-transparent text-muted",
              )}
            >
              {w.label}
              <span className="block text-xs font-semibold text-muted">
                {shortDate(w.id)} – {shortDate(addDays(w.id, 6))}
              </span>
            </button>
          ))}
        </div>
      </div>

      {week.isPending ? (
        <StateMessage title="Loading the week…" />
      ) : week.isError ? (
        <StateMessage title="Couldn't load this week">{week.error.message}</StateMessage>
      ) : (
        <WeekBody
          week={week.data}
          onOpen={(date, meal) => setOpen({ date, meal })}
          onApply={apply}
          primary={primaryButton}
        />
      )}

      {open && week.data && (
        <SlotSheet
          weekId={weekId}
          day={week.data.days.find((d) => d.date === open.date)!}
          days={week.data.days}
          meal={open.meal}
          slot={week.data.slots.find((s) => s.date === open.date && s.meal === open.meal)}
          onApply={apply}
          onClose={close}
        />
      )}

      {planning && week.data && <PlanDinnersFlow weekId={weekId} onClose={() => setPlanning(false)} />}

      {replanOpen && (
        <ReplanDialog
          busy={replan.isPending}
          onClose={closeReplan}
          onReplan={(keep) => replan.mutate(keep, { onSuccess: closeReplan })}
        />
      )}
    </>
  );
}

function WeekBody({
  week,
  onOpen,
  onApply,
  primary,
}: {
  week: WeekView;
  onOpen: (date: string, meal: Meal) => void;
  onApply: (changes: SlotChange[]) => void;
  primary: ReactNode;
}) {
  return (
    <>
      {week.clashes.length > 0 && (
        <div className="grid grid-cols-1 gap-3 px-4">
          <ClashBanner weekId={week.id} clashes={week.clashes} onApply={onApply} onOpen={onOpen} />
        </div>
      )}
      <div className="grid grid-cols-1 gap-3 px-4 pt-1 lg:grid-cols-[repeat(auto-fill,minmax(300px,1fr))] lg:items-start lg:gap-4">
        {week.days.map((day) => (
          <DayCard
            key={day.date}
            day={day}
            slots={week.slots.filter((s) => s.date === day.date)}
            today={day.date === todayIn()}
            onOpen={(meal) => onOpen(day.date, meal)}
          />
        ))}
      </div>
      <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom,0px))] z-[5] mt-3 flex bg-bg px-4 py-3 lg:hidden">
        {primary}
      </div>
    </>
  );
}
