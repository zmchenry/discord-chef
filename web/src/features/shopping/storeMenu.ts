import { Store as StoreIcon } from "lucide-react";

import type { Store } from "../../../../shared/schema";
import type { MenuItem } from "../../components/OverflowMenu";

/** One checkable "Buy at X" per store. No pin means the default store. */
export function storeMenuItems(stores: Store[], current: number | null, onPick: (storeId: number | null) => void): MenuItem[] {
  const fallback = (stores.find((s) => s.isDefault) ?? stores[0])?.id;
  const at = current !== null && stores.some((s) => s.id === current) ? current : fallback;
  return stores.map((s) => ({
    label: `Buy at ${s.name}`,
    icon: StoreIcon,
    checked: at === s.id,
    onSelect: () => at !== s.id && onPick(s.id === fallback ? null : s.id),
  }));
}
