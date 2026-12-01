import { describe, expect, it } from "vitest";

import type { Store } from "../../../../shared/schema";
import type { ShoppingItemView } from "../../../../shared/shopping";
import { listAsText, storeLists, storeSearchLink, storeTab } from "./storeView";

const SECTIONS = ["Produce", "Bakery", "Deli", "Pantry"];
const walmart: Store = { id: 1, name: "Walmart", sectionOrder: SECTIONS, isDefault: true, searchUrl: "https://www.walmart.com/search?q=" };
const publix: Store = { id: 2, name: "Publix", sectionOrder: ["Deli", "Produce", "Bakery", "Pantry"], isDefault: false, searchUrl: null };

let nextId = 1;
const item = (name: string, section: string | null, storeId: number, extra: Partial<ShoppingItemView> = {}): ShoppingItemView => ({
  id: nextId++,
  listId: 1,
  ingredientId: null,
  name,
  quantity: null,
  unit: null,
  amount: null,
  section,
  recipeIds: [],
  source: "generated",
  manualRank: null,
  checkedAt: null,
  checkedBy: null,
  storeId,
  replaces: [],
  ...extra,
});

describe("storeLists", () => {
  const items = [
    item("soba noodles", "Pantry", 1, { amount: "8 oz" }),
    item("bell peppers", "Produce", 1, { amount: "5" }),
    item("sliced deli turkey", "Deli", 2, { amount: "20 oz" }),
    item("garlic", "Produce", 1, { checkedAt: 2 }),
    item("eggs", null, 1, { checkedAt: 5 }),
    item("provolone cheese slices", null, 2, { checkedAt: 3 }),
  ];

  it("splits by store, in each store's aisle order, with checked items set apart", () => {
    const [w, p] = storeLists(items, [walmart, publix], "aisle");
    expect(w.store).toBe(walmart);
    expect(w.groups.map((g) => [g.section, g.items.map((i) => i.name)])).toEqual([
      ["Produce", ["bell peppers"]],
      ["Pantry", ["soba noodles"]],
    ]);
    expect(w.inCart.map((i) => i.name)).toEqual(["eggs", "garlic"]);
    expect(w.left).toBe(2);
    expect(p.groups.map((g) => g.items.map((i) => i.name))).toEqual([["sliced deli turkey"]]);
    expect(p.inCart.map((i) => i.name)).toEqual(["provolone cheese slices"]);
  });

  it("keeps check marks to their own store", () => {
    const [w, p] = storeLists(items, [walmart, publix], "aisle");
    expect(w.inCart.every((i) => i.storeId === walmart.id)).toBe(true);
    expect(p.inCart.every((i) => i.storeId === publix.id)).toBe(true);
  });

  it("sorts A–Z as one group", () => {
    const [w] = storeLists(items, [walmart, publix], "alpha");
    expect(w.groups).toHaveLength(1);
    expect(w.groups[0].items.map((i) => i.name)).toEqual(["bell peppers", "soba noodles"]);
  });
});

describe("store labels and links", () => {
  it.each([
    [walmart, 45, "Walmart order", "45 to add"],
    [walmart, 0, "Walmart order", "done"],
    [publix, 2, "Publix trip", "2 to get"],
  ] as const)("%s with %i left", (store, left, title, count) => {
    expect(storeTab(store, left)).toEqual({ title, count });
  });

  it("searches Walmart for the item, and has no link for Publix", () => {
    expect(storeSearchLink(walmart, "extra-firm tofu")).toBe("https://www.walmart.com/search?q=extra-firm%20tofu");
    expect(storeSearchLink(publix, "extra-firm tofu")).toBeNull();
  });
});

describe("listAsText", () => {
  it("copies what's left, by aisle", () => {
    const [w] = storeLists(
      [item("bell peppers", "Produce", 1, { amount: "5" }), item("garlic", "Produce", 1, { amount: "4 cloves" }), item("bagels", "Bakery", 1, { amount: "4" }), item("cereal", "Pantry", 1, { checkedAt: 1 })],
      [walmart, publix],
      "aisle",
    );
    expect(listAsText(w, "Nov 29 – Dec 5")).toBe(
      ["Walmart order, Nov 29 – Dec 5 (3)", "Produce\nBell peppers, 5\nGarlic, 4 cloves", "Bakery\nBagels, 4"].join("\n\n"),
    );
  });
});
