import { ArrowDownUp, ChevronLeft, ChevronRight, Copy, Plus, ReceiptText, SortAsc, Store as StoreIcon, X } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import type { Store } from "../../../../shared/schema";
import type { ShoppingItemView, ShoppingWeekResponse } from "../../../../shared/shopping";
import { itemKey } from "../../../../shared/shopping/aggregate";
import { splitAlreadyHave } from "../../../../shared/shopping/pantry";
import { addDays, defaultShoppingWeek, formatWeekRange } from "../../../../shared/shopping/week";
import { OverflowMenu, type MenuItem } from "../../components/OverflowMenu";
import { Button, Card, StateMessage } from "../../components/ui";
import { cx } from "../../lib/cx";
import { useChoose } from "../groceryReview/api";
import { AlreadyHave } from "../pantry/AlreadyHave";
import { useSetPantry } from "../pantry/api";
import { ScanReceiptModal } from "../receipts/ScanReceiptModal";
import { AddItem } from "./AddItem";
import { Fold } from "./Fold";
import { ItemList, ItemRows } from "./ItemList";
import { useAddItem, useCheckItem, useDeleteItem, useGenerate, useMoveItems, useShoppingWeek, useUpdateList } from "./queries";
import { SectionOrder } from "./SectionOrder";
import { OrderDone, WhichStore } from "./StoreSheets";
import { listAsText, ordersOnline, storeLists, storeTab, type StoreList } from "./storeView";

const TAB_KEY = "chef.shop.store";

function savedTab(): number | null {
  try {
    const v = Number(localStorage.getItem(TAB_KEY));
    return Number.isInteger(v) && v > 0 ? v : null;
  } catch {
    return null;
  }
}

function saveTab(storeId: number) {
  try {
    localStorage.setItem(TAB_KEY, String(storeId));
  } catch {
    // Private mode: the tab just isn't remembered.
  }
}

export function ShoppingPage() {
  const [params, setParams] = useSearchParams();
  const weekId = params.get("week") ?? defaultShoppingWeek(new Date());
  const week = useShoppingWeek(weekId);
  const generate = useGenerate(weekId);
  const update = useUpdateList(weekId);

  const goWeek = (days: number) => {
    const next = new URLSearchParams(params);
    next.set("week", addDays(weekId, days));
    setParams(next, { replace: true });
  };

  const [tab, setTab] = useState<number | null>(savedTab);
  const [adding, setAdding] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const [editingAisles, setEditingAisles] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  const list = week.data?.lists[0] ?? null;
  const stores = week.data?.stores ?? [];
  const store = stores.find((s) => s.id === tab) ?? stores[0] ?? null;
  const pick = (storeId: number) => {
    setTab(storeId);
    saveTab(storeId);
    setNote(null);
  };

  const menu: MenuItem[] = [];
  if (list && store) {
    menu.push({ label: "Which store", hint: `Move items between ${stores.map((s) => s.name).join(" and ")}`, icon: StoreIcon, onSelect: () => setChoosing(true) });
    menu.push({ label: "Sort by aisle", icon: ArrowDownUp, checked: list.sort !== "alpha", onSelect: () => update.mutate({ listId: list.id, sort: "aisle" }) });
    menu.push({ label: "Sort A–Z", icon: SortAsc, checked: list.sort === "alpha", onSelect: () => update.mutate({ listId: list.id, sort: "alpha" }) });
    menu.push({ label: `Change ${store.name}'s aisle order`, icon: ArrowDownUp, onSelect: () => setEditingAisles(true) });
  }
  if (week.data) menu.push({ label: "Scan a receipt", hint: "Real prices from a photo", icon: ReceiptText, onSelect: () => setScanning(true) });

  return (
    <>
      <header className="grid gap-0.5 px-4 pb-3 pt-3">
        <div className="-ml-3 flex items-center">
          <button type="button" aria-label="Previous week" onClick={() => goWeek(-7)} className="pressable grid size-11 place-items-center rounded-full text-muted">
            <ChevronLeft size={20} aria-hidden="true" />
          </button>
          <p className="m-0 text-xs font-bold uppercase tracking-[0.08em] text-muted">For {formatWeekRange(weekId)}</p>
          <button type="button" aria-label="Next week" onClick={() => goWeek(7)} className="pressable grid size-11 place-items-center rounded-full text-muted">
            <ChevronRight size={20} aria-hidden="true" />
          </button>
        </div>
        <div className="flex items-center justify-between gap-3">
          <h1 className="m-0 text-3xl">Shopping list</h1>
          <div className="flex items-center gap-1">
            {list && (
              <button
                type="button"
                aria-label={adding ? "Close add an item" : "Add an item"}
                aria-expanded={adding}
                onClick={() => setAdding(!adding)}
                className="pressable grid size-11 place-items-center rounded-full bg-surface-2 text-text"
              >
                {adding ? <X size={20} aria-hidden="true" /> : <Plus size={20} aria-hidden="true" />}
              </button>
            )}
            {menu.length > 0 && <OverflowMenu items={menu} title="Shopping list" />}
          </div>
        </div>
      </header>
      <div className="px-4">
        {week.isPending ? (
          <StateMessage title="Loading the list…" />
        ) : week.isError ? (
          <StateMessage title="Couldn't load the list">{week.error.message}</StateMessage>
        ) : !list || !store ? (
          <Card className="grid justify-items-start gap-3 p-4">
            <p className="m-0">No list for this week yet. Build it from the recipes planned for {formatWeekRange(weekId)}.</p>
            <Button onClick={() => generate.mutate(undefined)} disabled={generate.isPending}>
              {generate.isPending ? "Building…" : "Build the list"}
            </Button>
            {generate.isError && <p className="m-0 text-sm font-semibold text-danger">{generate.error.message}</p>}
          </Card>
        ) : (
          <StoreLists
            week={week.data}
            store={store}
            onPick={pick}
            adding={adding}
            choosing={choosing}
            onChoosing={setChoosing}
            editingAisles={editingAisles}
            onEditAisles={setEditingAisles}
            note={note}
            onNote={setNote}
          />
        )}
      </div>
      {scanning && week.data && (
        <ScanReceiptModal
          open
          onClose={() => setScanning(false)}
          stores={week.data.stores}
          defaultStoreId={store?.id ?? null}
          onSaved={(r, at) =>
            setNote(
              `Saved ${r.saved} ${r.saved === 1 ? "price" : "prices"}${at ? ` for ${at.name}` : ""} from the receipt` +
                (r.keptManual ? `, kept ${r.keptManual} you set yourself.` : "."),
            )
          }
        />
      )}
    </>
  );
}

function StoreTabs({ lists, active, onPick }: { lists: StoreList[]; active: Store; onPick: (storeId: number) => void }) {
  return (
    <div role="tablist" aria-label="Store" className="grid auto-cols-fr grid-flow-col gap-0.5 rounded-full bg-surface-2 p-[3px]">
      {lists.map(({ store, left }) => {
        const { title, count } = storeTab(store, left);
        const on = store.id === active.id;
        return (
          <button
            key={store.id}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onPick(store.id)}
            className={cx("grid min-h-12 rounded-full px-1 py-1 leading-tight transition-colors", on ? "bg-surface text-text shadow-card" : "text-muted")}
          >
            <span className="truncate text-[15px] font-bold">{title}</span>
            <span className="text-xs font-semibold">{count}</span>
          </button>
        );
      })}
    </div>
  );
}

function StoreLists({
  week,
  store,
  onPick,
  adding,
  choosing,
  onChoosing,
  editingAisles,
  onEditAisles,
  note,
  onNote,
}: {
  week: ShoppingWeekResponse;
  store: Store;
  onPick: (storeId: number) => void;
  adding: boolean;
  choosing: boolean;
  onChoosing: (on: boolean) => void;
  editingAisles: boolean;
  onEditAisles: (on: boolean) => void;
  note: string | null;
  onNote: (note: string | null) => void;
}) {
  const list = week.lists[0]!;
  const check = useCheckItem(week.weekId);
  const add = useAddItem(week.weekId);
  const remove = useDeleteItem(week.weekId);
  const move = useMoveItems(week.weekId);
  const pantry = useSetPantry();
  const choose = useChoose(week.weekId);
  const [finishing, setFinishing] = useState(false);

  const { toBuy, have } = useMemo(() => splitAlreadyHave(list.items), [list.items]);
  const lists = useMemo(() => storeLists(toBuy, week.stores, list.sort), [toBuy, week.stores, list.sort]);
  const here = lists.find((l) => l.store.id === store.id) ?? lists[0]!;
  const online = ordersOnline(here.store);
  const elsewhere = week.stores.find((s) => s.id !== here.store.id && !ordersOnline(s)) ?? null;
  const leftItems = here.groups.flatMap((g) => g.items);

  const rowProps = {
    recipes: week.recipes,
    store: here.store,
    inStore: !online,
    onCheck: (item: ShoppingItemView, checked: boolean) => item.id > 0 && check.mutate({ id: item.id, checked }),
    onRemove: (item: ShoppingItemView) => item.id > 0 && remove.mutate(item.id),
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(listAsText(here, formatWeekRange(week.weekId)));
      onNote(`Copied ${here.left} ${here.left === 1 ? "item" : "items"}`);
    } catch {
      onNote("Couldn't copy the list.");
    }
  };

  return (
    <div className="grid gap-4">
      <StoreTabs lists={lists} active={here.store} onPick={onPick} />

      {adding && (
        <AddItem
          placeholder={`Add to ${here.store.name}`}
          onAdd={(item) => add.mutate({ listId: list.id, ...item, storeId: here.store.id })}
        />
      )}

      {online && here.left > 0 && (
        <div className="flex items-center gap-3">
          <button type="button" onClick={copy} className="pressable inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-surface-2 px-4 text-sm font-bold">
            <Copy size={16} aria-hidden="true" />
            Copy list
          </button>
          {!note && <span className="text-[13px] leading-tight text-muted">The magnifier opens {here.store.name}'s search for that item.</span>}
        </div>
      )}
      {note && (
        <p className="m-0 px-1 text-sm font-semibold text-muted" role="status">
          {note}
        </p>
      )}

      {editingAisles && <SectionOrder key={here.store.id} weekId={week.weekId} store={here.store} onDone={() => onEditAisles(false)} />}

      {here.left === 0 && here.inCart.length === 0 ? (
        <StateMessage title={`Nothing for ${here.store.name}`}>
          {toBuy.length > 0 ? "Everything this week is on the other list." : "Plan some recipes for this week, or add an item with +."}
        </StateMessage>
      ) : here.left === 0 ? (
        <p className="m-0 px-1 font-semibold">{online ? `The ${here.store.name} order is done.` : `Everything from ${here.store.name} is in the cart.`}</p>
      ) : (
        <ItemList groups={here.groups} {...rowProps} />
      )}

      <Fold title={online ? "In the order" : "In the cart"} count={here.inCart.length}>
        <div className="overflow-hidden rounded-card bg-surface shadow-card">
          <ItemRows items={here.inCart} {...rowProps} />
        </div>
      </Fold>

      {online && here.left > 0 && here.inCart.length > 0 && (
        <Button variant="secondary" onClick={() => setFinishing(true)} className="w-full">
          Done with the order
        </Button>
      )}

      <AlreadyHave
        items={have}
        onNeed={(item) =>
          item.haveThisWeek
            ? choose.mutate([{ key: itemKey(item.ingredientId, item.name), choice: "get" }])
            : item.ingredientId != null && pantry.mutate({ ingredientId: item.ingredientId, onHand: false })
        }
      />

      {week.skipped.length > 0 && (
        <p className="m-0 px-1 text-sm text-muted">
          Skipped this week: {week.skipped.join(", ")}.{" "}
          <Link to={`/week?week=${week.weekId}&review=1`} className="inline-flex min-h-11 items-center font-bold text-accent">
            Change
          </Link>
        </p>
      )}

      {finishing && (
        <OrderDone
          store={here.store}
          left={leftItems}
          to={elsewhere}
          onClose={() => setFinishing(false)}
          onMove={() => {
            if (elsewhere) move.mutate({ items: leftItems.map((i) => ({ id: i.id, storeId: elsewhere.id })), remember: false });
            setFinishing(false);
          }}
        />
      )}
      {choosing && (
        <WhichStore
          items={toBuy}
          stores={week.stores}
          onClose={() => onChoosing(false)}
          onMove={(item, storeId) => move.mutate({ items: [{ id: item.id, storeId }], remember: true })}
        />
      )}
    </div>
  );
}
