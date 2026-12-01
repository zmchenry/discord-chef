import { Ban, Link2, PencilLine, Plus, Repeat, Tag, Utensils, type LucideIcon } from "lucide-react";

import type { Meal, SlotKind } from "../../../../shared/schema";
import type { WeekDay, WeekSlot } from "../../../../shared/planningApi";
import { Card } from "../../components/ui";
import { cx } from "../../lib/cx";
import { dayName, eventLine, MARKER_LABEL, MEAL_LABEL, shortDate, slotTitle } from "./format";

const MARKER_ICON: Record<Exclude<SlotKind, "recipe">, LucideIcon> = {
  leftovers: Repeat,
  eat_out: Utensils,
  skip: Ban,
  custom: PencilLine,
};

export function DayCard({
  day,
  slots,
  today = false,
  onOpen,
}: {
  day: WeekDay;
  slots: WeekSlot[];
  today?: boolean;
  onOpen: (meal: Meal) => void;
}) {
  const slot = (meal: Meal) => slots.find((s) => s.meal === meal);
  return (
    <Card className={cx("min-w-0 p-3", today && "shadow-[inset_0_0_0_1.5px_var(--color-primary)]")}>
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 pb-2">
        <h2 className="m-0 text-xl">
          {dayName(day.date)} <span className="font-body text-sm font-semibold text-muted">{shortDate(day.date)}</span>
          {today && <span className="ml-2 font-body text-sm font-bold text-primary">Today</span>}
        </h2>
        {day.theme && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-2.5 py-1 text-sm font-semibold text-primary">
            <Tag size={14} aria-hidden="true" />
            {day.theme.label}
          </span>
        )}
      </div>
      <DinnerRow slot={slot("dinner")} onOpen={() => onOpen("dinner")} />
      {day.events.length > 0 && <p className="m-0 truncate px-1 pt-1.5 text-sm text-muted">{eventLine(day.events)}</p>}
      <div className="grid grid-cols-2 gap-2 pt-1">
        {(["breakfast", "lunch"] as const).map((meal) => (
          <SmallSlot key={meal} meal={meal} slot={slot(meal)} onOpen={() => onOpen(meal)} />
        ))}
      </div>
    </Card>
  );
}

function DinnerRow({ slot, onOpen }: { slot: WeekSlot | undefined; onOpen: () => void }) {
  if (!slot) {
    return (
      <button
        type="button"
        onClick={onOpen}
        className="pressable flex min-h-14 w-full items-center gap-3 rounded-sm border border-dashed border-border bg-transparent px-3 text-left text-muted"
      >
        <span className="flex-1">Add dinner</span>
        <Plus size={20} className="text-primary" aria-hidden="true" />
      </button>
    );
  }
  const MarkerIcon = slot.kind === "recipe" ? null : slot.kind === "custom" && slot.linkUrl ? Link2 : MARKER_ICON[slot.kind];
  const title = slotTitle(slot);
  const auto = slot.source === "auto" && !slot.locked;
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`Dinner: ${title}`}
      className="pressable flex min-h-14 w-full min-w-0 items-center gap-3 rounded-sm bg-surface-2 px-3 py-2 text-left text-text"
    >
      <span className="min-w-0 flex-1">
        <span className={cx("flex items-center gap-1.5 font-semibold leading-snug", slot.kind === "skip" && "text-muted")}>
          {MarkerIcon && <MarkerIcon size={16} aria-hidden="true" className="shrink-0" />}
          <span className="line-clamp-2">
            {slot.recipe?.icon && slot.kind === "recipe" ? `${slot.recipe.icon} ` : ""}
            {title}
          </span>
        </span>
        {slot.kind === "recipe" && slot.recipe?.totalMinutes != null && (
          <span className="block text-sm text-muted">{slot.recipe.totalMinutes} min</span>
        )}
        {slot.kind === "custom" && <span className="block text-sm text-muted">{MARKER_LABEL.custom}</span>}
      </span>
      {auto && <span className="shrink-0 rounded-full bg-surface px-2 py-0.5 text-xs font-bold text-primary">auto</span>}
    </button>
  );
}

function SmallSlot({ meal, slot, onOpen }: { meal: Meal; slot: WeekSlot | undefined; onOpen: () => void }) {
  const title = slot ? slotTitle(slot) : null;
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={title ? `${MEAL_LABEL[meal]}: ${title}` : `Add ${MEAL_LABEL[meal].toLowerCase()}`}
      className="pressable flex min-h-11 min-w-0 items-center gap-1.5 rounded-sm bg-transparent px-1 text-left text-sm"
    >
      <span aria-hidden="true" className="shrink-0 font-bold text-muted">
        {MEAL_LABEL[meal][0]}
      </span>
      {title ? <span className="truncate text-muted">{title}</span> : <span className="truncate text-primary">Add</span>}
    </button>
  );
}
