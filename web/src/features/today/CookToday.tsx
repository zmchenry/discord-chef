import { Ban, ChefHat, ExternalLink, Mic, Repeat, Utensils } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";

import { DEFAULT_SERVINGS, formatServings } from "../../../../shared/household/servings";
import { addDays, sundayOf, WEEKDAY_LONG, weekdayOf, type WeekSlot, type WeekView } from "../../../../shared/planningApi";
import type { StructuredRecipe } from "../../../../shared/recipePresentation";
import { Button, Card, LinkButton } from "../../components/ui";
import { cx } from "../../lib/cx";
import { useRecipe } from "../../lib/queries";
import { PlanDinnersFlow } from "../guidedDinners/PlanDinnersFlow";
import { useWeekNutrition } from "../nutrition/api";
import { slotTitle } from "../planning/format";
import type { RecipeForSlot } from "../planning/typedMeal";
import { amountOf, ingredientName, scaleFactor } from "../recipeExperience/cookText";
import { dinnerTheme, type TodayDay } from "./moment";
import { TodayHeader } from "./TodayHeader";
import { dinnerOn, laterOpenDinner, tomorrowLine, tonightOf } from "./tonight";

export function CookToday({ day, thisWeek, nextWeek }: { day: TodayDay; thisWeek: WeekView; nextWeek: WeekView }) {
  const [flowAt, setFlowAt] = useState<string | null>(null);
  const weeks = [thisWeek, nextWeek];
  const slot = dinnerOn(weeks, day.date);
  const recipe = useRecipe(slot?.kind === "recipe" ? (slot.recipeId ?? undefined) : undefined);
  const tonight = tonightOf(slot, recipe.data, dinnerOn(weeks, addDays(day.date, -1)));
  const servings = usePlannedServings(day.thisWeek, day.date);
  const theme = thisWeek.days.find((d) => d.date === day.date);
  const eyebrow = [WEEKDAY_LONG[weekdayOf(day.date)], theme && dinnerTheme(theme)].filter(Boolean).join(" · ");
  const tomorrow = addDays(day.date, 1);
  const later = laterOpenDinner(thisWeek, day.date);

  const title =
    tonight.kind === "none"
      ? "Nothing planned tonight"
      : tonight.kind === "leftovers"
        ? "Tonight: leftovers"
        : `Tonight: ${slot ? slotTitle(slot) : ""}`;

  return (
    <>
      <TodayHeader eyebrow={eyebrow} title={title} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 px-4">
        {recipe.isError && <p className="m-0 text-sm font-semibold text-danger">Couldn't load the recipe: {recipe.error.message}</p>}
        {tonight.kind === "loading" && <p className="m-0 text-muted">Loading the recipe…</p>}
        {(tonight.kind === "cook" || tonight.kind === "no-steps") && (
          <RecipeTonight recipe={tonight.recipe} servings={servings} steps={tonight.kind === "cook"} />
        )}
        {tonight.kind === "typed" && <TypedTonight slot={tonight.slot} weekId={day.thisWeek} />}
        {tonight.kind === "leftovers" && (
          <OneLine icon={<Repeat size={20} aria-hidden="true" />}>
            {tonight.from ? `Leftovers from ${tonight.from}. Nothing to cook.` : "Leftovers. Nothing to cook."}
          </OneLine>
        )}
        {tonight.kind === "eat_out" && <OneLine icon={<Utensils size={20} aria-hidden="true" />}>Eating out tonight. Nothing to cook.</OneLine>}
        {tonight.kind === "skip" && <OneLine icon={<Ban size={20} aria-hidden="true" />}>No dinner planned on purpose. Nothing to cook.</OneLine>}
        {tonight.kind === "none" && (
          <Button className="w-full" onClick={() => setFlowAt(day.date)}>
            Plan tonight
          </Button>
        )}

        <div className="flex min-h-11 items-center justify-between gap-3 text-sm">
          <span className="text-muted">Tomorrow</span>
          {dinnerOn(weeks, tomorrow) ? (
            <span className="min-w-0 truncate text-right font-semibold">{tomorrowLine(weeks, day.date)}</span>
          ) : (
            <button type="button" onClick={() => setFlowAt(tomorrow)} className="pressable min-h-11 bg-transparent px-0 font-semibold text-primary">
              Nothing yet · Pick
            </button>
          )}
        </div>
        {later && (
          <button
            type="button"
            onClick={() => setFlowAt(later.date)}
            className="pressable -mt-2 flex min-h-11 items-center justify-between gap-3 bg-transparent px-0 text-sm"
          >
            <span className="text-muted">{later.label}</span>
            <span className="font-semibold text-primary">Pick</span>
          </button>
        )}
      </div>
      {flowAt && <PlanDinnersFlow weekId={sundayOf(flowAt)} startDate={flowAt} onClose={() => setFlowAt(null)} />}
    </>
  );
}

function usePlannedServings(weekId: string, date: string): number {
  const q = useWeekNutrition(weekId);
  const serves = q.data?.days.find((d) => d.date === date)?.meals.find((m) => m.meal === "dinner")?.serves;
  return serves ? serves.servings + serves.leftovers : DEFAULT_SERVINGS;
}

function RecipeTonight({ recipe: r, servings, steps }: { recipe: StructuredRecipe; servings: number; steps: boolean }) {
  const minutes = (r.prepMinutes ?? 0) + (r.cookMinutes ?? 0);
  const factor = scaleFactor(r.servings, servings);
  const facts = [`Cook for ${formatServings(servings)}`, minutes > 0 ? `about ${minutes} min` : null].filter(Boolean).join(" · ");
  return (
    <>
      <div className={cx("relative overflow-hidden rounded-card bg-surface-2", r.imageUrl ? "aspect-[16/10]" : "h-28")}>
        {r.imageUrl ? (
          <img src={r.imageUrl} alt="" className="size-full object-cover" />
        ) : (
          <span aria-hidden="true" className="grid size-full place-items-center text-5xl text-muted">
            {r.icon ?? <ChefHat size={40} />}
          </span>
        )}
        <span className="absolute bottom-2 left-2 rounded-full bg-bg/85 px-3 py-1 text-sm font-semibold">{facts}</span>
      </div>

      {steps ? (
        <LinkButton to={`/recipes/${r.id}/cook?servings=${servings}`} className="w-full">
          Start cooking
        </LinkButton>
      ) : (
        <>
          <p className="m-0 text-sm text-muted">
            {r.ingredients.length > 0 ? "This recipe has no steps yet." : "This recipe has no steps or ingredients yet."}
          </p>
          <LinkButton to={`/recipes/speak?recipe=${r.id}`} className="w-full">
            <Mic size={18} aria-hidden="true" /> Add steps by voice
          </LinkButton>
          <Link to={`/recipes/${r.id}`} className="-mt-1 inline-flex min-h-11 items-center justify-self-center text-sm font-semibold text-primary">
            Open recipe
          </Link>
        </>
      )}

      {r.ingredients.length > 0 && (
        <Card className="p-3">
          <h2 className="m-0 pb-2 font-body text-xs font-bold uppercase tracking-wider text-muted">What you need</h2>
          <ul className="m-0 grid list-none grid-cols-2 gap-x-4 gap-y-1.5 p-0 text-sm">
            {r.ingredients.map((i) => {
              const amount = amountOf(i, factor).primary;
              return (
                <li key={i.id} className="min-w-0">
                  {ingredientName(i, factor)}
                  {amount && <span className="text-muted"> {amount}</span>}
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </>
  );
}

function TypedTonight({ slot, weekId }: { slot: WeekSlot; weekId: string }) {
  const navigate = useNavigate();
  const forSlot: RecipeForSlot = { weekId, date: slot.date, meal: slot.meal, freeText: slot.freeText, linkUrl: slot.linkUrl };
  return (
    <>
      <p className="m-0 text-sm text-muted">No recipe attached yet.</p>
      {slot.linkUrl && (
        <a
          href={slot.linkUrl}
          target="_blank"
          rel="noreferrer"
          className="pressable inline-flex min-h-11 min-w-0 items-center gap-2 rounded-sm bg-surface px-3 font-semibold text-primary"
        >
          <ExternalLink size={18} aria-hidden="true" className="shrink-0" />
          <span className="truncate">{hostOf(slot.linkUrl)}</span>
        </a>
      )}
      <Button className="w-full" onClick={() => navigate("/recipes/new", { state: { forSlot } })}>
        Make this a recipe
      </Button>
    </>
  );
}

const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};

function OneLine({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <p className="m-0 flex items-center gap-3 rounded-card bg-surface p-4 font-semibold shadow-card">
      <span className="text-muted">{icon}</span>
      {children}
    </p>
  );
}
