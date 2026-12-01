// Which store each item is bought at, and estimated totals per store.
//
// Totals and the cheapest-store recommendation compare stores on unpinned
// items only: a pinned item costs the same wherever the rest is bought.

export interface PriceRow {
  ingredientId: number
  storeId: number
  cents: number
}

export interface StoreTotal {
  storeId: number
  // Sum of the known prices.
  cents: number
  // Items with a price at this store, out of `total` items on the list.
  priced: number
  total: number
}

// A store's total only counts as comparable when at least this share of
// the list has a price there.
export const MIN_PRICED_SHARE = 0.7

export interface PricedItem {
  ingredientId: number | null
  // The pinned store, null (or absent) for any store.
  storeId?: number | null
}

const unpinned = <T extends PricedItem>(items: readonly T[]) => items.filter((i) => i.storeId == null)

function priceTable(prices: readonly PriceRow[]) {
  const byStore = new Map<number, Map<number, number>>()
  for (const p of prices) {
    if (!byStore.has(p.storeId)) byStore.set(p.storeId, new Map())
    byStore.get(p.storeId)!.set(p.ingredientId, p.cents)
  }
  return byStore
}

// Totals of the unpinned items at each store.
export function storeTotals(
  allItems: readonly PricedItem[],
  prices: readonly PriceRow[],
  storeIds: readonly number[],
): StoreTotal[] {
  const items = unpinned(allItems)
  const byStore = priceTable(prices)
  return storeIds.map((storeId) => {
    const table = byStore.get(storeId)
    let cents = 0
    let priced = 0
    for (const item of items) {
      const c = item.ingredientId != null ? table?.get(item.ingredientId) : undefined
      if (c !== undefined) {
        cents += c
        priced++
      }
    }
    return { storeId, cents, priced, total: items.length }
  })
}

// The cheapest store among those with prices for at least 70% of the
// items, or null when no store qualifies (or the list is empty).
export function recommendStore(
  allItems: readonly PricedItem[],
  prices: readonly PriceRow[],
): { storeId: number; cents: number } | null {
  const items = unpinned(allItems)
  if (items.length === 0) return null
  const storeIds = [...new Set(prices.map((p) => p.storeId))].sort((a, b) => a - b)
  let best: { storeId: number; cents: number } | null = null
  for (const t of storeTotals(items, prices, storeIds)) {
    if (t.priced / t.total < MIN_PRICED_SHARE) continue
    if (!best || t.cents < best.cents) best = { storeId: t.storeId, cents: t.cents }
  }
  return best
}

// What the pinned items cost, each at its own store: one total per pinned
// store, in storeIds order.
export function pinnedTotals(
  items: readonly PricedItem[],
  prices: readonly PriceRow[],
  storeIds: readonly number[],
): StoreTotal[] {
  const byStore = priceTable(prices)
  return storeIds.flatMap((storeId) => {
    const mine = items.filter((i) => i.storeId === storeId)
    if (!mine.length) return []
    let cents = 0
    let priced = 0
    for (const item of mine) {
      const c = item.ingredientId != null ? byStore.get(storeId)?.get(item.ingredientId) : undefined
      if (c !== undefined) {
        cents += c
        priced++
      }
    }
    return [{ storeId, cents, priced, total: mine.length }]
  })
}

export interface StoreRef {
  id: number
  isDefault: boolean
}

const defaultStoreId = (stores: readonly StoreRef[]) => (stores.find((s) => s.isDefault) ?? stores[0])?.id ?? null

// Where an item is bought this week: its own store for the week, else the
// ingredient's pin, else the default store. A store not in `stores` (hidden)
// doesn't count.
export function itemStoreId(
  override: number | null | undefined,
  pin: number | null | undefined,
  stores: readonly StoreRef[],
): number | null {
  for (const id of [override, pin]) if (id != null && stores.some((s) => s.id === id)) return id
  return defaultStoreId(stores)
}

// One group per store, in `stores` order, each holding the items bought there.
export function splitByStore<T extends { storeId?: number | null }, S extends StoreRef>(
  items: readonly T[],
  stores: readonly S[],
): Array<{ store: S; items: T[] }> {
  const fallback = defaultStoreId(stores)
  return stores.map((store) => ({
    store,
    items: items.filter((i) => (i.storeId != null && stores.some((s) => s.id === i.storeId) ? i.storeId : fallback) === store.id),
  }))
}
