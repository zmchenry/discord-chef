import { ArrowRight, X } from "lucide-react";
import { useId } from "react";

import { displayIngredientName } from "../../../../shared/normalize";
import type { Store } from "../../../../shared/schema";
import type { ShoppingItemView } from "../../../../shared/shopping";
import { splitByStore } from "../../../../shared/shopping/store";
import { Sheet } from "../../components/Sheet";
import { Button, Card } from "../../components/ui";

export function WhichStore({
  items,
  stores,
  onMove,
  onClose,
}: {
  items: ShoppingItemView[];
  stores: Store[];
  onMove: (item: ShoppingItemView, storeId: number) => void;
  onClose: () => void;
}) {
  const titleId = useId();
  const groups = splitByStore(
    [...items].sort((a, b) => a.name.localeCompare(b.name)).map((item) => ({ item, storeId: item.usualStoreId ?? item.storeId })),
    stores,
  ).sort((a, b) => Number(a.store.isDefault) - Number(b.store.isDefault));
  const thisWeek = (item: ShoppingItemView, usual: number) =>
    item.storeId !== usual ? stores.find((s) => s.id === item.storeId)?.name : undefined;
  const other = (storeId: number) => stores.find((s) => s.id !== storeId) ?? null;
  return (
    <Sheet labelledBy={titleId} onClose={onClose} className="h-[88dvh]">
      <div className="flex items-center gap-2 px-3 pt-2">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="pressable grid size-11 place-items-center rounded-full text-text"
        >
          <X size={22} aria-hidden="true" />
        </button>
        <h2 id={titleId} className="m-0 text-xl">
          Which store
        </h2>
      </div>
      <p className="m-0 px-4 pb-2 text-sm text-muted">Tap an item to move it. Chef remembers, so it goes to that store every week.</p>
      <div className="grid gap-3 overflow-y-auto px-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))]">
        {groups.map(({ store, items: here }) => {
          const to = other(store.id);
          return (
            <section key={store.id} className="grid gap-1.5" aria-label={`At ${store.name}`}>
              <h3 className="m-0 px-1 font-body text-xs font-extrabold uppercase tracking-[0.08em] text-muted">
                {store.name} · {here.length}
              </h3>
              {here.length > 0 && to && (
                <Card className="overflow-hidden">
                  <ul className="m-0 list-none p-0">
                    {here.map(({ item }) => {
                      const elsewhere = thisWeek(item, store.id);
                      return (
                        <li key={item.id} className="border-b border-border last:border-b-0">
                          <button
                            type="button"
                            onClick={() => onMove(item, to.id)}
                            aria-label={`Move ${displayIngredientName(item.name)} to ${to.name}`}
                            className="pressable flex min-h-14 w-full items-center gap-3 px-3.5 py-2 text-left"
                          >
                            <span className="grid min-w-0 flex-1 leading-tight">
                              <span className="font-bold">{displayIngredientName(item.name)}</span>
                              {(item.amount || elsewhere) && (
                                <span className="text-[13px] text-muted">
                                  {[item.amount, elsewhere && `${elsewhere} this week`].filter(Boolean).join(" · ")}
                                </span>
                              )}
                            </span>
                            <span className="flex shrink-0 items-center gap-1 text-[13px] font-bold text-accent">
                              <ArrowRight size={16} aria-hidden="true" />
                              {to.name}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </Card>
              )}
            </section>
          );
        })}
      </div>
    </Sheet>
  );
}

export function OrderDone({
  store,
  left,
  to,
  onMove,
  onClose,
}: {
  store: Store;
  left: ShoppingItemView[];
  to: Store | null;
  onMove: () => void;
  onClose: () => void;
}) {
  const titleId = useId();
  const names = left.map((i) => displayIngredientName(i.name));
  return (
    <Sheet labelledBy={titleId} onClose={onClose}>
      <div className="grid gap-3 px-4 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] pt-3">
        <div className="grid gap-1">
          <h2 id={titleId} className="m-0 text-2xl">
            {left.length === 1 ? `1 isn't in the ${store.name} order` : `${left.length} aren't in the ${store.name} order`}
          </h2>
          <p className="m-0 text-sm text-muted">{names.join(", ")}</p>
        </div>
        {to && (
          <Button onClick={onMove} className="w-full">
            Get {left.length === 1 ? "it" : "them"} at {to.name} this week
          </Button>
        )}
        <Button variant="secondary" onClick={onClose} className="w-full">
          Leave {left.length === 1 ? "it" : "them"} on the {store.name} list
        </Button>
        {to && (
          <p className="m-0 text-[13px] text-muted">
            Only this week. Next week {left.length === 1 ? "it starts" : "they start"} at {store.name} again.
          </p>
        )}
      </div>
    </Sheet>
  );
}
