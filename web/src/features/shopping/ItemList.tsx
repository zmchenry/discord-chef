import { Check, Search, X } from "lucide-react";

import { displayIngredientName } from "../../../../shared/normalize";
import type { Store } from "../../../../shared/schema";
import type { ItemGroup } from "../../../../shared/shopping/sort";
import { Card } from "../../components/ui";
import { cx } from "../../lib/cx";
import { storeSearchLink, type Row } from "./storeView";

interface RowsProps {
  recipes: Record<string, string>;
  store: Store;
  inStore?: boolean;
  onCheck: (item: Row, checked: boolean) => void;
  onRemove: (item: Row) => void;
}

export function ItemList({ groups, ...rest }: RowsProps & { groups: ItemGroup<Row>[] }) {
  return (
    <div className="grid gap-4">
      {groups.map((g) => {
        const titled = g.section !== null || groups.length > 1;
        return (
          <section key={g.section ?? "-"} className="grid gap-1.5" aria-label={titled ? (g.section ?? "Other") : "Items"}>
            {titled && (
              <h2 className="m-0 flex justify-between px-1 font-body text-xs font-extrabold uppercase tracking-[0.08em] text-muted">
                <span>{g.section ?? "Other"}</span>
                <span>{g.items.length} left</span>
              </h2>
            )}
            <Card className="overflow-hidden">
              <ItemRows items={g.items} {...rest} />
            </Card>
          </section>
        );
      })}
    </div>
  );
}

function forText(item: Row, recipes: Record<string, string>): string | null {
  if (item.source === "staple") return "Staple";
  const names = item.recipeIds.map((id) => recipes[id]).filter(Boolean);
  const from = names.length > 2 ? `${names.length} recipes` : names.join(", ");
  const swap = item.replaces.length ? `for ${item.replaces.join(", ")}` : "";
  return [swap, from].filter(Boolean).join(" · ") || null;
}

export function ItemRows({ items, recipes, store, inStore, onCheck, onRemove }: RowsProps & { items: Row[] }) {
  return (
    <ul className="m-0 list-none p-0">
      {items.map((item) => {
        const name = displayIngredientName(item.name);
        const sub = forText(item, recipes);
        const search = !item.checked ? storeSearchLink(store, item.name) : null;
        return (
          <li key={item.id} className="flex items-center border-b border-border last:border-b-0">
            <label className={cx("flex min-w-0 flex-1 cursor-pointer items-center gap-3 py-2 pl-3.5 pr-2", inStore ? "min-h-16" : "min-h-14")}>
              <input type="checkbox" className="peer sr-only" checked={item.checked} onChange={(e) => onCheck(item, e.target.checked)} />
              <span
                aria-hidden="true"
                className="grid size-7 shrink-0 place-items-center rounded-sm border-2 border-muted text-bg transition-colors peer-checked:border-accent peer-checked:bg-accent peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary"
              >
                {item.checked && <Check size={16} strokeWidth={3.5} />}
              </span>
              <span className="grid min-w-0 flex-1 leading-tight">
                <span className={cx("font-bold", inStore && "text-[17px]", item.checked && "text-muted line-through decoration-2")}>{name}</span>
                {sub && (
                  <span className={cx("line-clamp-2 text-[13px] text-muted", item.checked && "opacity-70")}>
                    {item.replaces.length > 0 && (
                      <span className="mr-1 rounded-full bg-tint-green px-1.5 py-px text-[11px] font-bold text-tint-green-ink">swap</span>
                    )}
                    {sub}
                  </span>
                )}
              </span>
              {item.amount && (
                <span className={cx("shrink-0 whitespace-nowrap text-sm font-bold tabular-nums text-muted", item.checked && "opacity-70")}>
                  {item.amount}
                </span>
              )}
            </label>
            {search && (
              <a
                href={search}
                target="_blank"
                rel="noreferrer"
                aria-label={`Find ${name} at ${store.name}`}
                className="pressable mr-1 grid size-11 shrink-0 place-items-center rounded-full text-accent hover:bg-surface-2"
              >
                <Search size={20} aria-hidden="true" />
              </a>
            )}
            {item.source !== "generated" && item.id > 0 && (
              <button
                type="button"
                onClick={() => onRemove(item)}
                aria-label={`Remove ${name}`}
                className="pressable mr-1 grid size-11 shrink-0 place-items-center rounded-full text-muted hover:bg-surface-2"
              >
                <X size={18} aria-hidden="true" />
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
