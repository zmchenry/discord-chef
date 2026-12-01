import { useState } from "react";

import type { GroceryChoicesInput, GroceryReview } from "../../../../shared/groceryReview";
import { displayIngredientName } from "../../../../shared/normalize";
import { cx } from "../../lib/cx";
import { ChoiceSheet } from "./ChoiceSheet";
import { recipeRows, type RowView } from "./logic";

type Choose = (choice: GroceryChoicesInput["choices"][number]) => void;

export function ChoiceLabel({ view }: { view: RowView }) {
  return (
    <span
      className={cx(
        "max-w-[45%] shrink-0 truncate rounded-full text-sm font-bold",
        view.quiet && "px-1 text-muted",
        view.choice === "have" && "bg-surface-2 px-3 py-1 text-text",
        view.choice === "skip" && "bg-surface-2 px-3 py-1 text-muted",
        view.choice === "swap" && "bg-tint-green px-3 py-1 text-tint-green-ink",
      )}
    >
      {view.choice === "swap" ? `→ ${view.label}` : view.label}
    </span>
  );
}

export function ChoiceRow({ view, dim, onOpen }: { view: RowView; dim?: boolean; onOpen: () => void }) {
  const name = displayIngredientName(view.row.name);
  const sub = [view.row.amount, view.note].filter(Boolean).join(" · ");
  return (
    <li className="border-b border-border last:border-b-0">
      <button
        type="button"
        onClick={onOpen}
        aria-label={`${name}: ${view.label}. Change`}
        className="pressable flex min-h-14 w-full items-center gap-3 bg-transparent px-4 py-2 text-left"
      >
        <span className="grid min-w-0 flex-1 leading-tight">
          <span className={cx("font-bold", dim && "text-muted", view.choice === "skip" && "text-muted line-through decoration-2")}>
            {name}
          </span>
          {sub && <span className="text-[13px] text-muted">{sub}</span>}
        </span>
        <ChoiceLabel view={view} />
      </button>
    </li>
  );
}

export function RecipeChoices({
  review,
  recipeId,
  onChoose,
  limit,
}: {
  review: GroceryReview;
  recipeId: string;
  onChoose: Choose;
  limit?: number;
}) {
  const [editing, setEditing] = useState<string | null>(null);
  const [basicsOpen, setBasicsOpen] = useState(false);
  const { open, decided, basics } = recipeRows(review, recipeId);
  const shown = limit !== undefined ? open.filter((v) => v.row.choice === null).slice(0, limit) : open;
  const current = [...open, ...decided, ...basics].find((v) => v.row.key === editing);

  return (
    <>
      {shown.length > 0 && (
        <ul className="m-0 list-none p-0">
          {shown.map((v) => (
            <ChoiceRow key={v.row.key} view={v} onOpen={() => setEditing(v.row.key)} />
          ))}
        </ul>
      )}
      {limit === undefined && decided.length > 0 && (
        <ul className="m-0 list-none border-t border-border p-0" aria-label="Decided in an earlier recipe">
          {decided.map((v) => (
            <ChoiceRow key={v.row.key} view={v} dim onOpen={() => setEditing(v.row.key)} />
          ))}
        </ul>
      )}
      {limit === undefined && basics.length > 0 && (
        <>
          {basicsOpen ? (
            <ul className="m-0 list-none border-t border-border p-0" aria-label="Always on hand">
              {basics.map((v) => (
                <ChoiceRow key={v.row.key} view={v} dim onOpen={() => setEditing(v.row.key)} />
              ))}
            </ul>
          ) : (
            <div className="flex min-h-14 items-center justify-between gap-3 border-t border-border px-4 py-2 text-sm text-muted">
              <span className="min-w-0">
                Always on hand:{" "}
                <span className="font-semibold text-text">{displayIngredientName(basics.map((v) => v.row.name).join(", "))}</span>
              </span>
              <button
                type="button"
                onClick={() => setBasicsOpen(true)}
                className="pressable min-h-11 shrink-0 rounded-full bg-transparent px-2 font-bold text-accent"
              >
                Change
              </button>
            </div>
          )}
        </>
      )}
      {current && (
        <ChoiceSheet
          view={current}
          onChoose={(c) => {
            onChoose(c);
            setEditing(null);
          }}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}
