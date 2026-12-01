import { Ban, Check, GripVertical, PackageX, Trash2 } from "lucide-react";
import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

import { displayIngredientName } from "../../../../shared/normalize";
import type { Store } from "../../../../shared/schema";
import type { ShoppingItemView } from "../../../../shared/shopping";
import type { ItemGroup } from "../../../../shared/shopping/sort";
import { ActionMenu, type MenuItem } from "../../components/OverflowMenu";
import { Card } from "../../components/ui";
import { cx } from "../../lib/cx";
import { StoreBadge } from "./StorePin";
import { storeMenuItems } from "./storeMenu";

export type Row = ShoppingItemView & { checked: boolean };

interface ListProps {
  groups: ItemGroup<Row>[];
  recipes: Record<string, string>;
  stores: Store[];
  // My order: rows get a drag handle.
  reorder: boolean;
  onCheck: (item: Row, checked: boolean) => void;
  onRemove: (item: Row) => void;
  onMove: (item: Row, rank: number) => void;
  onPin: (item: Row, storeId: number | null) => void;
  // Pantry: the ingredient is out again, so it shows up next time.
  onUsedUp?: (item: Row) => void;
  onSkip?: (item: Row) => void;
}

type RowsProps = Omit<ListProps, "groups"> & { items: Row[] };

export function ItemList({ groups, ...rest }: ListProps) {
  const { reorder } = rest;
  return (
    <div className="grid gap-4">
      {groups.map((g) => {
        const left = g.items.filter((i) => !i.checked).length;
        const titled = !reorder && groups.length > 0 && (g.section !== null || groups.length > 1);
        return (
          <section key={g.section ?? "-"} className="grid gap-1.5" aria-label={titled ? (g.section ?? "Other") : "Items"}>
            {titled && (
              <h2 className="m-0 flex justify-between px-1 font-body text-xs font-extrabold uppercase tracking-[0.08em] text-muted">
                <span>{g.section ?? "Other"}</span>
                <span>{left ? `${left} left` : "Done"}</span>
              </h2>
            )}
            <Card className="overflow-hidden">
              <Rows items={g.items} {...rest} />
            </Card>
          </section>
        );
      })}
    </div>
  );
}

// Items pinned to a store other than the trip's: bought on a separate stop,
// so they sit apart with their own count and estimate.
export function AlsoAt({ store, cents, ...rest }: RowsProps & { store: Store; cents: number | null }) {
  const left = rest.items.filter((i) => !i.checked).length;
  return (
    <section className="grid gap-1.5" aria-label={`Also at ${store.name}`}>
      <div className="flex items-end justify-between gap-2 px-1">
        <h2 className="m-0 flex items-center gap-2 font-body text-xs font-extrabold uppercase tracking-[0.08em] text-muted">
          Also at <StoreBadge name={store.name} className="text-[13px] normal-case tracking-normal" />
        </h2>
        <span className="font-body text-xs font-extrabold uppercase tracking-[0.08em] text-muted">
          {left ? `${left} left` : "Done"}
        </span>
      </div>
      <p className="m-0 px-1 text-[13px] text-muted">
        Always bought at {store.name}
        {cents !== null && cents > 0 ? `, about $${Math.round(cents / 100)}` : ""}. Not in the trip's total.
      </p>
      <Card className="overflow-hidden">
        <Rows {...rest} />
      </Card>
    </section>
  );
}

function forText(item: Row, recipes: Record<string, string>): string | null {
  if (item.source === "staple") return "Staple";
  const names = item.recipeIds.map((id) => recipes[id]).filter(Boolean);
  const from = names.length > 2 ? `${names.length} recipes` : names.join(", ");
  const swap = item.replaces.length ? `for ${item.replaces.join(", ")}` : "";
  return [swap, from].filter(Boolean).join(" · ") || null;
}

// The rank that puts `item` at `index` among `order` (which excludes it).
function rankAt(order: Row[], index: number): number {
  const rank = (i: number) => order[i].manualRank ?? i;
  if (order.length === 0) return 0;
  if (index <= 0) return rank(0) - 1;
  if (index >= order.length) return rank(order.length - 1) + 1;
  return (rank(index - 1) + rank(index)) / 2;
}

function rowMenu(
  item: Row,
  stores: Store[],
  onPin: RowsProps["onPin"],
  onRemove: RowsProps["onRemove"],
  onUsedUp?: RowsProps["onUsedUp"],
  onSkip?: RowsProps["onSkip"],
): MenuItem[] {
  const menu: MenuItem[] = item.ingredientId != null ? storeMenuItems(stores, item.storeId, (s) => onPin(item, s)) : [];
  if (onUsedUp && item.onHand) menu.push({ label: "Used it up", hint: "Goes on the list next time", icon: PackageX, onSelect: () => onUsedUp(item) });
  if (onSkip && item.source === "generated" && !item.replaces.length && !item.checked)
    menu.push({ label: "Skip this week", hint: "Off the list until the week's review says otherwise", icon: Ban, onSelect: () => onSkip(item) });
  if (item.source !== "generated") menu.push({ label: "Remove from list", icon: Trash2, destructive: true, onSelect: () => onRemove(item) });
  return menu;
}

function Rows({ items, recipes, stores, reorder, onCheck, onRemove, onMove, onPin, onUsedUp, onSkip }: RowsProps) {
  const listRef = useRef<HTMLUListElement>(null);
  // While dragging: the item, how far it has moved, the slot it would land in.
  const [drag, setDrag] = useState<{ id: number; startY: number; dy: number; mids: number[]; from: number; to: number } | null>(
    null,
  );

  const movable = items.filter((i) => !i.checked);

  const move = (item: Row, to: number) => {
    const others = movable.filter((i) => i.id !== item.id);
    const from = movable.findIndex((i) => i.id === item.id);
    if (to === from) return;
    onMove(item, rankAt(others, to));
  };

  const startDrag = (e: PointerEvent<HTMLButtonElement>, item: Row) => {
    const rows = [...(listRef.current?.querySelectorAll<HTMLElement>("[data-movable]") ?? [])];
    const mids = rows.map((r) => {
      const b = r.getBoundingClientRect();
      return b.top + b.height / 2;
    });
    const from = movable.findIndex((i) => i.id === item.id);
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrag({ id: item.id, startY: e.clientY, dy: 0, mids, from, to: from });
  };

  const onPointerMove = (e: PointerEvent<HTMLButtonElement>) => {
    if (!drag) return;
    const dy = e.clientY - drag.startY;
    const y = drag.mids[drag.from] + dy;
    // Slot = how many other rows' midpoints are above the dragged centre.
    const to = drag.mids.filter((m, i) => i !== drag.from && m < y).length;
    setDrag({ ...drag, dy, to });
  };

  const endDrag = (item: Row) => {
    if (drag) move(item, drag.to);
    setDrag(null);
  };

  const onKey = (e: KeyboardEvent, item: Row) => {
    const from = movable.findIndex((i) => i.id === item.id);
    if (e.key === "ArrowUp" && from > 0) move(item, from - 1);
    else if (e.key === "ArrowDown" && from < movable.length - 1) move(item, from + 1);
    else return;
    e.preventDefault();
  };

  // Where the drop line goes: before the row at `to` in the list without the
  // dragged row.
  const others = drag ? movable.filter((i) => i.id !== drag.id) : [];
  const dropBefore = drag && drag.to !== drag.from ? (others[drag.to]?.id ?? null) : null;
  const dropAtEnd = !!drag && drag.to !== drag.from && drag.to >= others.length;
  const lastMovable = movable[movable.length - 1]?.id;

  return (
    <ul ref={listRef} className="m-0 list-none p-0">
      {items.map((item) => {
        const sub = forText(item, recipes);
        const dragging = drag?.id === item.id;
        const canMove = reorder && !item.checked;
        const pin = item.storeId != null ? stores.find((s) => s.id === item.storeId) : undefined;
        const menu = reorder || item.id < 0 ? [] : rowMenu(item, stores, onPin, onRemove, onUsedUp, onSkip);
        return (
          <li
            key={item.id}
            data-movable={canMove || undefined}
            style={dragging ? { transform: `translateY(${drag.dy}px)` } : undefined}
            className={cx(
              "relative flex items-center border-b border-border last:border-b-0",
              dragging && "z-10 rounded-sm bg-surface shadow-card",
              dropBefore === item.id && !dragging && "shadow-[inset_0_2px_0_var(--color-primary)]",
              dropAtEnd && item.id === lastMovable && !dragging && "shadow-[inset_0_-2px_0_var(--color-primary)]",
            )}
          >
            <label className="flex min-h-14 min-w-0 flex-1 cursor-pointer items-center gap-3 py-2 pl-3.5 pr-2">
              <input
                type="checkbox"
                className="peer sr-only"
                checked={item.checked}
                onChange={(e) => onCheck(item, e.target.checked)}
              />
              <span
                aria-hidden="true"
                className="grid size-7 shrink-0 place-items-center rounded-sm border-2 border-muted text-bg transition-colors peer-checked:border-accent peer-checked:bg-accent peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary"
              >
                {item.checked && <Check size={16} strokeWidth={3.5} />}
              </span>
              <span className="grid min-w-0 flex-1 leading-tight">
                <span
                  className={cx(
                    "font-bold",
                    item.checked && "text-muted line-through decoration-2",
                  )}
                >
                  {displayIngredientName(item.name)}
                </span>
                {sub && (
                  <span className={cx("line-clamp-2 text-[13px] text-muted", item.checked && "opacity-70")}>
                    {item.replaces.length > 0 && (
                      <span className="mr-1 rounded-full bg-tint-green px-1.5 py-px text-[11px] font-bold text-tint-green-ink">swap</span>
                    )}
                    {sub}
                  </span>
                )}
              </span>
              {(item.amount || pin) && (
                <span className={cx("grid shrink-0 justify-items-end gap-1", item.checked && "opacity-70")}>
                  {item.amount && <span className="whitespace-nowrap text-sm font-bold tabular-nums text-muted">{item.amount}</span>}
                  {pin && <StoreBadge name={pin.name} />}
                </span>
              )}
            </label>
            {menu.length > 0 ? (
              <ActionMenu
                items={menu}
                label={`More for ${displayIngredientName(item.name)}`}
                title={displayIngredientName(item.name)}
                triggerClassName="pressable grid size-11 shrink-0 place-items-center rounded-full bg-transparent text-muted hover:bg-surface-2"
              />
            ) : (
              !reorder && <span aria-hidden="true" className="w-11 shrink-0" />
            )}
            {canMove && (
              <button
                type="button"
                aria-label={`Move ${item.name}. Use the arrow keys, or drag.`}
                onPointerDown={(e) => startDrag(e, item)}
                onPointerMove={onPointerMove}
                onPointerUp={() => endDrag(item)}
                onPointerCancel={() => setDrag(null)}
                onKeyDown={(e) => onKey(e, item)}
                className="grid h-14 w-12 shrink-0 cursor-grab touch-none place-items-center text-muted"
              >
                <GripVertical size={20} aria-hidden="true" />
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
