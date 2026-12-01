import { describe, expect, it } from 'vitest'

import { pinnedTotals, recommendStore, storeTotals } from '../../shared/shopping/store'

// Store pins: an ingredient always bought at one store.

const price = (storeId: number, ingredientId: number, cents: number) => ({ storeId, ingredientId, cents })

describe('recommendStore with pins', () => {
  // Store 1 is cheaper for bread and milk, store 2 only wins if the pinned
  // turkey (only priced at 2) counted.
  const prices = [price(1, 1, 200), price(1, 2, 300), price(2, 1, 250), price(2, 2, 350), price(2, 3, 900)]
  it.each([
    ['unpinned: turkey makes store 1 fall under 70% priced', [{ ingredientId: 1 }, { ingredientId: 2 }, { ingredientId: 3 }], { storeId: 2, cents: 1500 }],
    ['pinned turkey is left out of the comparison', [{ ingredientId: 1 }, { ingredientId: 2 }, { ingredientId: 3, storeId: 2 }], { storeId: 1, cents: 500 }],
    ['only pinned items: nothing to compare', [{ ingredientId: 3, storeId: 2 }], null],
  ] as const)('%s', (_name, items, expected) => {
    expect(recommendStore(items, prices)).toEqual(expected)
  })

  it('totals count unpinned items, and pinned ones are priced at their store', () => {
    const items = [{ ingredientId: 1 }, { ingredientId: 2 }, { ingredientId: 3, storeId: 2 }]
    expect(storeTotals(items, prices, [1, 2])).toEqual([
      { storeId: 1, cents: 500, priced: 2, total: 2 },
      { storeId: 2, cents: 600, priced: 2, total: 2 },
    ])
    expect(pinnedTotals(items, prices, [1, 2])).toEqual([{ storeId: 2, cents: 900, priced: 1, total: 1 }])
  })
})
