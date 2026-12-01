import { ChevronRight } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

import type { GroceryReview } from "../../../../shared/groceryReview";
import { WEEKDAY_LONG, weekdayOf, type WeekView } from "../../../../shared/planningApi";
import { Button, Card } from "../../components/ui";
import { cx } from "../../lib/cx";
import { useWeekAction } from "../planning/queries";
import { useChoose } from "./api";
import { RecipeChoices } from "./ChoiceRow";
import { confirmRecipe, recipeRows, type CardState } from "./logic";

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

  if (state.kind === "hidden") return null;
  if (state.kind === "done")
    return (
      <Link
        to={`/shop?week=${week.id}`}
        className="pressable mx-4 mb-3 flex min-h-14 items-center justify-between gap-3 rounded-card bg-surface px-4 text-text no-underline shadow-card"
      >
        <span>
          <span className="font-bold">Groceries reviewed</span>
          <span className="text-muted"> · {state.toGet} to get</span>
        </span>
        <span className="flex items-center gap-1 text-sm font-bold text-primary">
          Shopping list <ChevronRight size={18} aria-hidden="true" />
        </span>
      </Link>
    );

  if (state.kind === "build")
    return (
      <Card className="mx-4 mb-3 grid gap-3 p-4 shadow-[inset_0_0_0_1.5px_var(--color-primary)]">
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
      </Card>
    );

  const recipe = review.recipes[state.recipeIndex]!;
  const weekday = WEEKDAY_LONG[weekdayOf(recipe.date)];
  const open = recipeRows(review, recipe.recipeId).open.filter((v) => v.row.choice === null);
  const more = Math.max(0, open.length - 3);
  const afterList = week.status === "planned";

  return (
    <Card className="mx-4 mb-3 overflow-hidden shadow-[inset_0_0_0_1.5px_var(--color-primary)]">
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
      </div>
    </Card>
  );
}
