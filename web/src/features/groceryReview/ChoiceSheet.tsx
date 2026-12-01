import { useQuery } from "@tanstack/react-query";
import { ArrowRightLeft, Ban, Check, Home, ShoppingCart, type LucideIcon } from "lucide-react";
import { useDeferredValue, useId, useState } from "react";

import type { GroceryChoice, GroceryChoicesInput } from "../../../../shared/groceryReview";
import { displayIngredientName } from "../../../../shared/normalize";
import { Sheet } from "../../components/Sheet";
import { cx } from "../../lib/cx";
import { shoppingApi } from "../shopping/api";
import { dayShort, type RowView } from "./logic";

const OPTIONS: Array<{ choice: Exclude<GroceryChoice, "swap">; label: string; hint: string; icon: LucideIcon }> = [
  { choice: "get", label: "Get", hint: "Put it on the list", icon: ShoppingCart },
  { choice: "have", label: "Have", hint: "We have it this week", icon: Home },
  { choice: "skip", label: "Skip", hint: "Leave it out this week", icon: Ban },
];

export function ChoiceSheet({
  view,
  onChoose,
  onClose,
}: {
  view: RowView;
  onChoose: (c: GroceryChoicesInput["choices"][number]) => void;
  onClose: () => void;
}) {
  const titleId = useId();
  const name = displayIngredientName(view.row.name);
  const [swapping, setSwapping] = useState(view.choice === "swap");
  const [q, setQ] = useState(view.row.swapName ? displayIngredientName(view.row.swapName) : "");
  const query = useDeferredValue(q.trim());
  const matches = useQuery({
    queryKey: ["ingredients", "search", query],
    queryFn: ({ signal }) => shoppingApi.searchIngredients(query, signal),
    enabled: swapping && query.length > 1,
    placeholderData: (prev) => prev,
  });
  const key = view.row.key;
  const shared = [...view.also, ...(view.decided && !view.also.some((a) => a.recipeId === view.decided!.recipeId) ? [view.decided] : [])];

  return (
    <Sheet labelledBy={titleId} onClose={onClose}>
      <div className="grid gap-1 px-4 pb-2 pt-3">
        <h2 id={titleId} className="m-0 text-2xl">
          {name}
        </h2>
        <p className="m-0 text-sm text-muted">
          {[view.row.amount, view.row.inPantry ? "in the pantry" : null].filter(Boolean).join(" · ") || "No amount given"}
        </p>
        {shared.length > 0 && (
          <p className="m-0 text-sm text-accent">
            Also in {shared.map((a) => `${dayShort(a.date)}, ${a.title}`).join("; ")}. {shared.length > 1 ? "This decides it for all of them." : "This decides it for both."}
          </p>
        )}
      </div>
      <div className="grid gap-1 overflow-y-auto px-2 pb-4">
        {OPTIONS.map((o) => (
          <Option
            key={o.choice}
            icon={o.icon}
            label={o.label}
            hint={o.hint}
            selected={!swapping && view.choice === o.choice}
            onClick={() => onChoose({ key, choice: o.choice })}
          />
        ))}
        <Option
          icon={ArrowRightLeft}
          label="Swap"
          hint={view.row.swapName ? `For ${displayIngredientName(view.row.swapName)}` : "Buy something else instead"}
          selected={swapping}
          onClick={() => setSwapping(true)}
        />
        {swapping && (
          <form
            className="grid gap-2 px-2 pt-1"
            onSubmit={(e) => {
              e.preventDefault();
              if (q.trim()) onChoose({ key, choice: "swap", swapName: q.trim() });
            }}
          >
            <label className="grid gap-1 text-sm font-semibold text-muted">
              Buy instead, this week
              <input
                autoFocus
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Greek yogurt"
                maxLength={100}
                className="min-h-11 rounded-sm border border-border bg-surface px-3 text-base font-normal text-text placeholder:text-muted"
              />
            </label>
            <ul className="m-0 flex list-none flex-wrap gap-2 p-0" aria-label="Matches">
              {(matches.data ?? [])
                .filter((i) => i.name !== view.row.name)
                .slice(0, 5)
                .map((i) => (
                  <li key={i.id}>
                    <button
                      type="button"
                      onClick={() => onChoose({ key, choice: "swap", swapName: i.name })}
                      className="pressable min-h-11 rounded-full bg-tint-green px-3 text-sm font-bold text-tint-green-ink"
                    >
                      {displayIngredientName(i.name)}
                      {i.section && <span className="font-semibold opacity-80"> · {i.section}</span>}
                    </button>
                  </li>
                ))}
            </ul>
            <button
              type="submit"
              disabled={!q.trim()}
              className="pressable min-h-11 rounded-full bg-primary px-4 font-semibold text-on-primary disabled:opacity-60"
            >
              {q.trim() ? `Swap for ${q.trim()}` : "Swap"}
            </button>
          </form>
        )}
      </div>
    </Sheet>
  );
}

function Option({
  icon: Icon,
  label,
  hint,
  selected,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  hint: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cx(
        "pressable flex min-h-14 items-center gap-3 rounded-sm px-3 text-left",
        selected ? "bg-surface-2" : "bg-transparent hover:bg-surface-2",
      )}
    >
      <Icon size={20} aria-hidden="true" className="shrink-0 text-muted" />
      <span className="grid flex-1 leading-tight">
        <span className="font-bold">{label}</span>
        <span className="text-sm text-muted">{hint}</span>
      </span>
      {selected && <Check size={20} aria-hidden="true" className="shrink-0 text-primary" />}
    </button>
  );
}
