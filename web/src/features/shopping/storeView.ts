import { displayIngredientName } from "../../../../shared/normalize";
import type { ShoppingSort, Store } from "../../../../shared/schema";
import type { ShoppingItemView } from "../../../../shared/shopping";
import { sortItems, type ItemGroup } from "../../../../shared/shopping/sort";
import { splitByStore } from "../../../../shared/shopping/store";

export type Row = ShoppingItemView & { checked: boolean };

export const ordersOnline = (store: Store) => store.searchUrl !== null;

// Untested on Liz's phone: whether this opens Walmart's Android app or the site.
export function storeSearchLink(store: Store, itemName: string): string | null {
  return store.searchUrl ? `${store.searchUrl}${encodeURIComponent(itemName)}` : null;
}

export function storeTab(store: Store, left: number): { title: string; count: string } {
  const online = ordersOnline(store);
  return {
    title: `${store.name} ${online ? "order" : "trip"}`,
    count: left === 0 ? "done" : `${left} to ${online ? "add" : "get"}`,
  };
}

export interface StoreList {
  store: Store;
  groups: ItemGroup<Row>[];
  inCart: Row[];
  left: number;
}

export function storeLists(toBuy: readonly ShoppingItemView[], stores: readonly Store[], sort: ShoppingSort): StoreList[] {
  const mode = sort === "alpha" ? "alpha" : "aisle";
  return splitByStore(toBuy, stores).map(({ store, items }) => {
    const rows = items.map((i) => ({ ...i, checked: i.checkedAt !== null }));
    const open = rows.filter((r) => !r.checked);
    const inCart = rows.filter((r) => r.checked).sort((a, b) => (b.checkedAt ?? 0) - (a.checkedAt ?? 0));
    return { store, groups: sortItems(open, mode, store), inCart, left: open.length };
  });
}

export function listAsText(list: StoreList, weekRange: string): string {
  const head = `${storeTab(list.store, list.left).title}, ${weekRange} (${list.left})`;
  const sections = list.groups.map((g) =>
    [g.section ?? (list.groups.length > 1 ? "Other" : null), ...g.items.map((i) => [displayIngredientName(i.name), i.amount].filter(Boolean).join(", "))]
      .filter((line) => line !== null)
      .join("\n"),
  );
  return [head, ...sections].join("\n\n");
}
