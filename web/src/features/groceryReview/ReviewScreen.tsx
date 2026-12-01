import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";

import { recipeDone, type GroceryReview } from "../../../../shared/groceryReview";
import { WEEKDAY_LONG, weekdayOf, type WeekView } from "../../../../shared/planningApi";
import { Button, Card } from "../../components/ui";
import { cx } from "../../lib/cx";
import { MEAL_LABEL, shortDate } from "../planning/format";
import { useWeekAction } from "../planning/queries";
import { useChoose } from "./api";
import { RecipeChoices } from "./ChoiceRow";
import { confirmRecipe, firstOpenRecipe } from "./logic";

export function ReviewScreen({ week, review, onClose }: { week: WeekView; review: GroceryReview; onClose: () => void }) {
  const [index, setIndex] = useState(() => firstOpenRecipe(review));
  const choose = useChoose(week.id);
  const finish = useWeekAction(week.id, "finish");
  const navigate = useNavigate();
  const top = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
    };
  }, []);
  useEffect(() => {
    top.current?.scrollTo({ top: 0 });
  }, [index]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !document.querySelector('[role="dialog"]') && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const at = Math.min(index, review.recipes.length - 1);
  const recipe = review.recipes[at]!;
  const next = review.recipes[at + 1];
  const day = week.days.find((d) => d.date === recipe.date);
  const theme = recipe.meal === "dinner" && day?.theme?.meals.includes("dinner") ? day.theme.label : null;
  const last = !next;
  const busy = choose.isPending || finish.isPending;

  const advance = async () => {
    const pending = confirmRecipe(review, recipe.recipeId);
    if (pending.length) await choose.mutateAsync(pending);
    if (!last) return setIndex(at + 1);
    if (week.status === "planned") return onClose();
    await finish.mutateAsync();
    navigate(`/shop?week=${week.id}`);
  };

  return createPortal(
    <div
      ref={top}
      role="dialog"
      aria-modal="true"
      aria-labelledby="grocery-review-title"
      className="fixed inset-0 z-20 overflow-y-auto bg-bg pb-28"
    >
      <div className="mx-auto max-w-xl">
        <div className="flex items-center gap-2 px-2 pt-3">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close the review"
            className="pressable grid size-11 place-items-center rounded-full bg-transparent text-text"
          >
            <X size={22} />
          </button>
          <span className="flex-1 text-sm text-muted">
            Groceries · {shortDate(week.id)} – {shortDate(week.days[6]!.date)}
          </span>
          <span className="pr-3 text-sm text-muted">
            {at + 1} of {review.recipes.length}
          </span>
        </div>
        <div className="px-4 pb-3">
          <ol className="m-0 mt-2 flex list-none gap-1 p-0" aria-label="Recipes">
            {review.recipes.map((r, i) => (
              <li key={r.recipeId} className="flex-1">
                <button
                  type="button"
                  aria-label={`${r.title}${recipeDone(r) ? ", done" : ""}`}
                  aria-current={i === at ? "step" : undefined}
                  onClick={() => setIndex(i)}
                  className="flex h-6 w-full items-center bg-transparent p-0"
                >
                  <span
                    className={cx(
                      "block h-1 w-full rounded-full",
                      i === at ? "bg-primary/60" : recipeDone(r) ? "bg-primary" : "bg-surface-2",
                    )}
                  />
                </button>
              </li>
            ))}
          </ol>
          <h1 id="grocery-review-title" className="m-0 mt-2 text-3xl">
            {recipe.title}
          </h1>
          <p className="m-0 mt-1 text-sm text-muted">
            {WEEKDAY_LONG[weekdayOf(recipe.date)]} {MEAL_LABEL[recipe.meal].toLowerCase()}
            {theme ? ` · ${theme}` : ""}
          </p>
        </div>
        <Card className="mx-4 overflow-hidden">
          <RecipeChoices key={recipe.recipeId} review={review} recipeId={recipe.recipeId} onChoose={(c) => choose.mutate([c])} />
        </Card>
        {last && review.nothingToReview.length > 0 && (
          <p className="m-0 mt-3 px-4 text-sm text-muted">
            Nothing to review: {review.nothingToReview.map((n) => n.title).join(", ")}. They add nothing to the list.
          </p>
        )}
        {(choose.isError || finish.isError) && (
          <p className="m-0 mt-3 px-4 text-sm font-semibold text-danger" role="alert">
            Couldn't save: {(choose.error ?? finish.error)?.message}
          </p>
        )}
      </div>
      <div className="fixed inset-x-0 bottom-0 bg-bg px-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] pt-3">
        <div className="mx-auto flex max-w-xl gap-2">
          <Button variant="ghost" className="shadow-[inset_0_0_0_1px_var(--color-border)]" disabled={at === 0} onClick={() => setIndex(at - 1)}>
            Back
          </Button>
          <Button className="min-w-0 flex-1" disabled={busy} onClick={() => void advance().catch(() => undefined)}>
            <span className="truncate">
              {next ? `Next: ${next.title}` : week.status === "draft" ? (finish.isPending ? "Building…" : "Build the list") : "Done"}
            </span>
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
