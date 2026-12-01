import { useQuery } from "@tanstack/react-query";
import { ChevronRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import type { GroceryReview } from "../../../../shared/groceryReview";
import { weekToBuyCount } from "../../../../shared/shopping/pantry";
import { WEEKDAY_LONG, weekdayOf, type WeekView } from "../../../../shared/planningApi";
import { Button, Card } from "../../components/ui";
import { cx } from "../../lib/cx";
import { useWeekAction } from "../planning/queries";
import { shoppingApi } from "../shopping/api";
import { shoppingKey } from "../shopping/queries";
import { useChoose, useSeenCameOff } from "./api";
import { RecipeChoices } from "./ChoiceRow";
import { cameOffText, confirmRecipe, recipeRows, type CardState } from "./logic";

export function ReviewCard({
  week,
  review,
  state,
  onOpen,
}: {
  week: WeekView;
  review: GroceryReview;
  state: CardState;
  onOpen: () => void;
}) {
  const choose = useChoose(week.id);
  const finish = useWeekAction(week.id, "finish");
  const navigate = useNavigate();
  const build = () =>
    finish.mutate(undefined, { onSuccess: () => navigate(`/shop?week=${week.id}`) });
  const list = useQuery({
    queryKey: shoppingKey(week.id),
    queryFn: ({ signal }) => shoppingApi.week(week.id, signal),
    enabled: state.kind === "done",
  });
  const { mutate: markSeen } = useSeenCameOff(week.id);
  const [cameOff, setCameOff] = useState<string | null>(null);
  const sent = useRef(false);
  const visible = state.kind !== "hidden";
  useEffect(() => {
    if (!review.cameOff) {
      sent.current = false;
      return;
    }
    if (!visible || sent.current) return;
    sent.current = true;
    setCameOff(cameOffText(review.cameOff));
    markSeen();
  }, [visible, review.cameOff, markSeen]);
  const cameOffLine = cameOff && <p className="m-0 px-1 pt-1 text-[13px] text-muted">{cameOff}</p>;

  if (state.kind === "hidden") return null;
  if (state.kind === "done")
    return (
      <div className="mx-4 mb-3 grid gap-1">
        <Link
          to={`/shop?week=${week.id}`}
          className="pressable flex min-h-14 items-center justify-between gap-3 rounded-card bg-surface px-4 text-text no-underline shadow-card"
        >
          <span className="min-w-0 truncate">
            <span className="font-bold">Groceries reviewed</span>
            {list.data && <span className="text-muted"> · {weekToBuyCount(list.data.lists)} to get</span>}
          </span>
          <ChevronRight size={20} aria-hidden="true" className="shrink-0 text-muted" />
        </Link>
        {cameOffLine}
      </div>
    );

  if (state.kind === "build")
    return (
      <Card className="mx-4 mb-3 grid gap-3 p-4 ring-[1.5px] ring-inset ring-primary">
        <div>
          <p className="m-0 text-xs font-bold uppercase tracking-[0.08em] text-primary">Groceries</p>
          <p className="m-0 mt-1 text-lg font-bold">Every ingredient is decided</p>
        </div>
        {finish.isError && <p className="m-0 text-sm font-semibold text-danger">{finish.error.message}</p>}
        <Button onClick={build} disabled={finish.isPending}>
          {finish.isPending ? "Building…" : "Build the list"}
        </Button>
        <button type="button" onClick={onOpen} className="pressable min-h-11 bg-transparent text-sm font-bold text-accent">
          Look again
        </button>
        {cameOffLine}
      </Card>
    );

  const recipe = review.recipes[state.recipeIndex]!;
  const weekday = WEEKDAY_LONG[weekdayOf(recipe.date)];
  const open = recipeRows(review, recipe.recipeId).open.filter((v) => v.row.choice === null);
  const more = Math.max(0, open.length - 3);
  const afterList = week.status === "planned";

  return (
    <Card className="mx-4 mb-3 overflow-hidden ring-[1.5px] ring-inset ring-primary">
      <div className="px-4 pt-3.5">
        <p className="m-0 text-xs font-bold uppercase tracking-[0.08em] text-primary">
          {afterList ? "Groceries" : `Groceries · ${state.done} of ${state.total} recipes`}
        </p>
        {!afterList && (
          <div className="mt-2 flex gap-1" aria-hidden="true">
            {review.recipes.map((r, i) => (
              <span
                key={r.recipeId}
                className={cx("h-1 flex-1 rounded-full", i < state.done ? "bg-primary" : i === state.recipeIndex ? "bg-primary/60" : "bg-surface-2")}
              />
            ))}
          </div>
        )}
        <p className="m-0 mt-2 text-lg font-bold leading-snug">
          {afterList ? `${recipe.title} is new on ${weekday}` : recipe.title}
        </p>
        <p className="m-0 text-sm text-muted">
          {afterList ? "It's already on the list. Check what's new." : `${weekday} · ${open.length} to decide`}
        </p>
      </div>
      <div className="mx-3 mt-2 overflow-hidden rounded-sm bg-surface-2/50">
        <RecipeChoices review={review} recipeId={recipe.recipeId} limit={3} onChoose={(c) => choose.mutate([c])} />
      </div>
      <div className="grid gap-1 p-3">
        {choose.isError && <p className="m-0 text-sm font-semibold text-danger">{choose.error.message}</p>}
        {afterList ? (
          <Button disabled={choose.isPending} onClick={() => choose.mutate(confirmRecipe(review, recipe.recipeId))}>
            Done
          </Button>
        ) : (
          <Button onClick={onOpen}>{more ? `Keep going · ${more} more here` : "Keep going"}</Button>
        )}
        {cameOffLine}
      </div>
    </Card>
  );
}
