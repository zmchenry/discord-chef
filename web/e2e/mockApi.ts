import type { Page, Route } from "@playwright/test";

import type { GroceryReview } from "../../shared/groceryReview";
import type { HistoryEntryWire, HistoryResponse } from "../../shared/mealHistory";
import type { WeekView } from "../../shared/planningApi";
import type { StructuredRecipe as Recipe } from "../../shared/recipePresentation";
import type { RecipeSummary, Store } from "../../shared/schema";
import type { ShoppingItemView, ShoppingWeekResponse } from "../../shared/shopping";
import { addDays, localDate } from "../../shared/shopping/week";

// Answers /api/* in the browser so the smoke test needs no Worker or D1.
// Responses are typed against shared/schema.ts, so contract drift fails tsc.
export const recipe: Recipe = {
  id: "7f1c1f43-7a35-4a5e-8d3e-1f2b3c4d5e6f",
  title: "Sheet-pan chicken fajitas with a very long title that has to wrap",
  description: "Weeknight staple.",
  sourceUrl: "https://example.com/fajitas",
  imageUrl: null,
  icon: "🌮",
  servings: 4,
  prepMinutes: 15,
  cookMinutes: 25,
  instructions: ["Slice everything.", "Roast at 425°F for 25 minutes."],
  notes: null,
  tags: ["dinner", "fast"],
  ingredients: [
    { id: 1, position: 0, rawText: "1.5 lb chicken thighs", ingredientId: 1, ingredientName: "chicken thighs", quantity: 1.5, unit: "lb", note: null, optional: false, group: null, flavors: [] },
    { id: 2, position: 1, rawText: "3 bell peppers", ingredientId: 2, ingredientName: "bell pepper", quantity: 3, unit: null, note: null, optional: false, group: null, flavors: [] },
  ],
  createdBy: "dev@example.com",
  createdAt: 1_763_200_000_000,
  updatedAt: 1_763_200_000_000,
  archivedAt: null,
  notionPageId: null,
};

const summary: RecipeSummary = {
  id: recipe.id,
  title: recipe.title,
  description: recipe.description,
  icon: recipe.icon,
  imageUrl: null,
  servings: recipe.servings,
  prepMinutes: recipe.prepMinutes,
  cookMinutes: recipe.cookMinutes,
  tags: recipe.tags,
  updatedAt: recipe.updatedAt,
  ingredientCount: recipe.ingredients.length,
};

// What saving the typed "tacos" as a recipe creates (the server Title-Cases it).
const tacos: Recipe = {
  ...recipe,
  id: "3b2e8f4a-6c1d-4f7e-9a5b-8d0c2e4f6a1b",
  title: "Tacos",
  description: null,
  sourceUrl: "https://www.instagram.com/reel/abc/",
  icon: null,
  servings: null,
  prepMinutes: null,
  cookMinutes: null,
  instructions: [],
  tags: [],
  ingredients: [],
};

const slotRecipes = new Map(
  [recipe, tacos].map((r) => [r.id, { id: r.id, title: r.title, icon: r.icon, totalMinutes: null }]),
);

// A week with one locked dinner, one auto-picked lunch, a typed dinner and a calendar chip.
// `full` plans every meal of every day with the one recipe instead.
function weekView(start: string, now: Date, full = false): WeekView {
  const day = (i: number) => new Date(Date.parse(`${start}T00:00:00Z`) + i * 86_400_000).toISOString().slice(0, 10);
  const ref = { id: recipe.id, title: recipe.title, icon: recipe.icon, totalMinutes: 40 };
  return {
    id: start,
    status: "draft",
    changedSinceFinish: false,
    days: Array.from({ length: 7 }, (_, i) => ({
      date: day(i),
      weekday: i,
      theme: i === 2 ? { weekday: 2, label: "Taco Tuesday", tags: ["mexican"], meals: ["dinner"] } : null,
      constraints: i === 2 ? [{ kind: "max_minutes", minutes: 25, meals: ["dinner"], reason: "Soccer 5:30–7 → 25 min or less" }] : [],
      events: i === 2 ? [{ title: "Soccer", time: "5:30–7", allDay: false }] : [],
    })),
    slots: [
      { date: day(2), meal: "dinner", kind: "recipe", recipeId: recipe.id, recipe: ref, freeText: null, linkUrl: null, source: "manual", locked: true },
      { date: day(3), meal: "lunch", kind: "recipe", recipeId: recipe.id, recipe: ref, freeText: null, linkUrl: null, source: "auto", locked: false },
      { date: day(4), meal: "dinner", kind: "custom", recipeId: null, recipe: null, freeText: "tacos", linkUrl: "https://www.instagram.com/reel/abc/", source: "manual", locked: false },
      { date: day(6), meal: "dinner", kind: "eat_out", recipeId: null, recipe: null, freeText: null, linkUrl: null, source: "manual", locked: false },
    ],
    summary: { filled: 4, total: 21, estCostCents: null, shared: [] },
    ...(full && {
      slots: Array.from({ length: 7 }, (_, i) =>
        (["breakfast", "lunch", "dinner"] as const).map((meal) => ({
          date: day(i),
          meal,
          kind: "recipe" as const,
          recipeId: recipe.id,
          recipe: ref,
          freeText: null,
          linkUrl: null,
          source: "manual" as const,
          locked: false,
        })),
      ).flat(),
      summary: { filled: 21, total: 21, estCostCents: null, shared: [] },
    }),
    calendar: "ok",
    calendarFetchedAt: now.getTime() - 12 * 60_000,
    clashes: [],
  };
}

const historyEntry = (today: string, over: Partial<HistoryEntryWire>): HistoryEntryWire => ({
  date: addDays(today, -1),
  meal: "dinner",
  status: "eaten",
  confirmed: false,
  plannedKind: "recipe",
  plannedRecipeId: recipe.id,
  plannedText: null,
  plannedTitle: recipe.title,
  recipeId: recipe.id,
  freeText: null,
  rating: null,
  note: null,
  loggedBy: null,
  recipe: { id: recipe.id, title: recipe.title, icon: recipe.icon, imageUrl: null },
  ...over,
});

// Yesterday: a long unbroken title, an eaten recipe, and an ate-out that had a recipe planned.
const historyEntries = (today: string): HistoryEntryWire[] => [
  historyEntry(today, { meal: "dinner", plannedKind: "custom", plannedRecipeId: null, recipeId: null, recipe: null, plannedText: "Grandma'sFamousSlowCookerTurkeyChili", plannedTitle: "Grandma'sFamousSlowCookerTurkeyChili" }),
  historyEntry(today, { meal: "lunch" }),
  historyEntry(today, { meal: "breakfast", status: "ate_out", confirmed: true, recipeId: null, recipe: null }),
];

const historyResponse = (today: string): HistoryResponse => ({
  from: addDays(today, -55),
  to: today,
  entries: historyEntries(today),
  stats: {
    meals: 3,
    cooked: 2,
    ateOut: 1,
    skipped: 0,
    mostMade: [],
    variety: { last4: 2, prev4: 0 },
    proteins: [],
    cuisines: [],
    homeDinnerStreak: { current: 1, best: 1 },
  },
});

const row = (name: string, extra: Partial<GroceryReview["recipes"][number]["rows"][number]> = {}) => ({
  key: `n:${name}`,
  ingredientId: null,
  name,
  amount: null,
  basic: false,
  inPantry: false,
  choice: null,
  swapName: null,
  ...extra,
});

const dayAfter = (start: string, i: number) => new Date(Date.parse(`${start}T00:00:00Z`) + i * 86_400_000).toISOString().slice(0, 10);

// Next week's grocery review: two real dinners from production, at 2 servings.
export function groceryReview(start: string): GroceryReview {
  const day = (i: number) => new Date(Date.parse(`${start}T00:00:00Z`) + i * 86_400_000).toISOString().slice(0, 10);
  return {
    weekId: start,
    status: "draft",
    hasList: false,
    hasChoices: false,
    nothingToReview: [],
    cameOff: null,
    recipes: [
      {
        recipeId: "bake",
        title: "Chicken and Zucchini Bake",
        date: day(0),
        meal: "dinner",
        rows: [
          row("rotisserie chicken", { amount: "1½ cups" }),
          row("zucchini", { amount: "2" }),
          row("stuffing mix", { amount: "1 box" }),
          row("butter", { amount: "¼ cup", inPantry: true }),
          row("sour cream", { amount: "¼ cup" }),
        ],
      },
      {
        recipeId: "thai",
        title: "Thai Peanut Coconut Chicken",
        date: day(4),
        meal: "dinner",
        rows: [
          row("chicken breast", { amount: "¾ lb" }),
          row("zucchini", { amount: "1" }),
          row("cilantro", { amount: "2 tbsp" }),
          row("soy sauce", { amount: "1 tbsp", basic: true }),
        ],
      },
    ],
  };
}

const SECTIONS = ["Produce", "Bakery", "Deli", "Meat & Seafood", "Dairy & Eggs", "Frozen", "Pantry"];
const stores: Store[] = [
  { id: 1, name: "Walmart", sectionOrder: SECTIONS, isDefault: true, searchUrl: "https://www.walmart.com/search?q=" },
  { id: 2, name: "Publix", sectionOrder: SECTIONS, isDefault: false, searchUrl: null },
];

function shoppingWeek(start: string): ShoppingWeekResponse {
  let id = 100;
  const item = (name: string, amount: string, section: string, storeId: number, extra: Partial<ShoppingItemView> = {}): ShoppingItemView => ({
    id: id++,
    listId: 9,
    ingredientId: id,
    name,
    quantity: null,
    unit: null,
    amount,
    section,
    recipeIds: [recipe.id],
    source: "generated",
    manualRank: null,
    checkedAt: null,
    checkedBy: null,
    storeId,
    usualStoreId: storeId,
    replaces: [],
    ...extra,
  });
  return {
    weekId: start,
    lists: [
      {
        id: 9,
        weekId: start,
        trip: null,
        storeId: 1,
        status: "open",
        generatedAt: 1,
        sort: "aisle",
        items: [
          item("bell peppers", "5", "Produce", 1),
          item("garlic", "4 cloves", "Produce", 1),
          item("bagels", "4", "Bakery", 1),
          item("chili crisp", "3 tbsp", "Pantry", 1),
          item("soba noodles", "8 oz", "Pantry", 1),
          item("sliced deli turkey", "20 oz", "Deli", 2),
          item("kosher salt", "", "Pantry", 1, { amount: null, onHand: true }),
          item("extra virgin olive oil", "1 tbsp", "Pantry", 1, { onHand: true }),
          item("shredded mexican cheese blend", "¾ cup", "Dairy & Eggs", 1, { onHand: true }),
        ],
        totals: [],
        pinnedTotals: [],
        recommendation: null,
        learned: { sections: {}, ingredients: {} },
      },
    ],
    recipes: { [recipe.id]: recipe.title },
    stores,
    skipped: [],
  };
}

export interface MockCalls {
  moved: Array<{ items: Array<{ id: number; storeId: number }>; remember: boolean }>;
  checked: Array<{ id: number; checked: boolean }>;
  choices: Array<Array<{ key: string; choice: string; swapName?: string }>>;
  finished: string[];
  seenCameOff: number;
  logged: Array<Record<string, unknown>>;
  parsed: Array<{ text: string; meal: string }>;
  saved: Array<{ date: string; people: string[]; items: Array<{ meal: string; label: string }> }>;
}

// `reviewed`: every meal planned, the week finished and its groceries reviewed, and Tacos
// taken off Tuesday since. `now` fixes the page's clock and dates the mock's history from it;
// without it both run on the real clock.
export async function mockApi(
  page: Page,
  { full = false, reviewed = false, now }: { full?: boolean; reviewed?: boolean; now?: Date } = {},
): Promise<MockCalls> {
  if (now) await page.clock.setFixedTime(now);
  const clock = () => now ?? new Date();
  const weeks = new Map<string, WeekView>();
  const weekFor = (start: string) => {
    if (!weeks.has(start)) weeks.set(start, { ...weekView(start, clock(), full || reviewed), ...(reviewed && { status: "planned" as const }) });
    return weeks.get(start)!;
  };
  const reviews = new Map<string, GroceryReview>();
  const reviewFor = (start: string) => {
    if (!reviews.has(start)) {
      const review = groceryReview(start);
      reviews.set(
        start,
        reviewed
          ? {
              ...review,
              status: "planned",
              hasList: true,
              hasChoices: true,
              recipes: review.recipes.map((r) => ({ ...r, rows: r.rows.map((x) => ({ ...x, choice: "get" as const })) })),
              cameOff: {
                dinners: [{ title: "Tacos", date: dayAfter(start, 2) }],
                left: ["lean ground beef", "taco seasoning", "romaine lettuce"],
              },
            }
          : review,
      );
    }
    return reviews.get(start)!;
  };
  const calls: MockCalls = { moved: [], checked: [], choices: [], finished: [], seenCameOff: 0, logged: [], parsed: [], saved: [] };
  const lists = new Map<string, ShoppingWeekResponse>();
  const listFor = (start: string) => {
    if (!lists.has(start)) lists.set(start, shoppingWeek(start));
    return lists.get(start)!;
  };
  const editItems = (start: string, fn: (i: ShoppingItemView) => ShoppingItemView) => {
    const w = listFor(start);
    lists.set(start, { ...w, lists: w.lists.map((l) => ({ ...l, items: l.items.map(fn) })) });
  };
  const logged: HistoryEntryWire[] = [];
  await page.route("**/api/**", async (route: Route) => {
    const url = new URL(route.request().url());
    const json = (body: unknown, status = 200) => route.fulfill({ status, json: body });
    switch (true) {
      case url.pathname === "/api/me":
        return json({ email: "dev@example.com", displayName: null });
      case url.pathname === "/api/recipes" && route.request().method() === "POST":
        return json(tacos, 201);
      case url.pathname === "/api/recipes":
        return json({ recipes: [summary] });
      case url.pathname === `/api/recipes/${recipe.id}`:
        return json(recipe);
      case /^\/api\/weeks\/[\d-]+$/.test(url.pathname):
        return json(weekFor(url.pathname.split("/").pop()!));
      case route.request().method() === "PUT" && /^\/api\/weeks\/[\d-]+\/slots\/[\d-]+\/\w+$/.test(url.pathname): {
        const [, , , start, , date, meal] = url.pathname.split("/");
        const week = weekFor(start!);
        const body = route.request().postDataJSON();
        const slot = {
          date: date!,
          meal: meal as WeekView["slots"][number]["meal"],
          kind: body.kind,
          recipeId: body.recipeId,
          recipe: (body.kind === "recipe" && slotRecipes.get(body.recipeId)) || null,
          freeText: body.freeText ?? null,
          linkUrl: body.linkUrl ?? null,
          source: "manual" as const,
          locked: body.locked ?? false,
        };
        const next = { ...week, slots: [...week.slots.filter((s) => !(s.date === date && s.meal === meal)), slot] };
        weeks.set(start!, next);
        return json(next);
      }
      case url.pathname === "/api/history":
        return json(historyResponse(localDate(clock())));
      case url.pathname === "/api/history/pending":
        return json({ entries: [...historyEntries(localDate(clock())), ...logged] });
      case url.pathname === "/api/history/log" && route.request().method() === "PUT": {
        const body = route.request().postDataJSON();
        calls.logged.push(body);
        const entry = historyEntry(localDate(clock()), { ...body, confirmed: true });
        logged.splice(0, logged.length, ...logged.filter((e) => !(e.date === entry.date && e.meal === entry.meal)), entry);
        return json(entry);
      }
      case url.pathname === "/api/food-log/me":
        return json({ person: "Zach", people: ["Zach", "Liz"] });
      case url.pathname === "/api/food-log/parse": {
        const body = route.request().postDataJSON();
        calls.parsed.push(body);
        const item = (label: string) => ({
          meal: "dinner",
          label,
          quantity: null,
          kcal: 200,
          protein: null,
          carbs: null,
          fat: null,
          fiber: null,
          source: "estimate",
          recipeId: null,
          servings: null,
          confidence: "medium",
          brand: null,
          recipeTitle: null,
        });
        return json({ items: body.text.split(",").map((t: string) => item(t.trim())), source: "claude", message: null });
      }
      case url.pathname === "/api/food-log" && route.request().method() === "POST":
        calls.saved.push(route.request().postDataJSON());
        return json({ items: [] });
      case /^\/api\/weeks\/[\d-]+\/groceries$/.test(url.pathname):
        return json(reviewFor(url.pathname.split("/")[3]!));
      case /^\/api\/weeks\/[\d-]+\/groceries\/came-off$/.test(url.pathname): {
        const start = url.pathname.split("/")[3]!;
        calls.seenCameOff++;
        reviews.set(start, { ...reviewFor(start), cameOff: null });
        return json(reviewFor(start));
      }
      case /^\/api\/weeks\/[\d-]+\/groceries\/choices$/.test(url.pathname): {
        const start = url.pathname.split("/")[3]!;
        const { choices } = route.request().postDataJSON() as { choices: MockCalls["choices"][number] };
        calls.choices.push(choices);
        const review = reviewFor(start);
        const next: GroceryReview = {
          ...review,
          hasChoices: true,
          recipes: review.recipes.map((r) => ({
            ...r,
            rows: r.rows.map((x) => {
              const c = choices.find((c) => c.key === x.key);
              return c ? { ...x, choice: c.choice as typeof x.choice, swapName: c.swapName?.toLowerCase() ?? null } : x;
            }),
          })),
        };
        reviews.set(start, next);
        return json(next);
      }
      case /^\/api\/weeks\/[\d-]+\/finish$/.test(url.pathname): {
        const start = url.pathname.split("/")[3]!;
        calls.finished.push(start);
        weeks.set(start, { ...weekFor(start), status: "planned" });
        return json(weekFor(start));
      }
      case /^\/api\/weeks\/[\d-]+\/shopping$/.test(url.pathname):
        return json(listFor(url.pathname.split("/")[3]!));
      case /^\/api\/weeks\/[\d-]+\/shopping\/stores$/.test(url.pathname): {
        const start = url.pathname.split("/")[3]!;
        const body = route.request().postDataJSON() as MockCalls["moved"][number];
        calls.moved.push(body);
        editItems(start, (i) => {
          const to = body.items.find((m) => m.id === i.id)?.storeId;
          if (to === undefined) return i;
          return { ...i, storeId: to, usualStoreId: body.remember ? to : i.usualStoreId, checkedAt: to === i.storeId ? i.checkedAt : null };
        });
        return json(listFor(start));
      }
      case /^\/api\/shopping\/items\/\d+$/.test(url.pathname) && route.request().method() === "PATCH": {
        const itemId = Number(url.pathname.split("/").pop());
        const { checked } = route.request().postDataJSON() as { checked: boolean };
        calls.checked.push({ id: itemId, checked });
        let found: ShoppingItemView | undefined;
        for (const start of lists.keys())
          editItems(start, (i) => (i.id === itemId ? (found = { ...i, checkedAt: checked ? clock().getTime() : null }) : i));
        return json(found);
      }
      case url.pathname === "/api/stores":
        return json({ stores });
      case /^\/api\/weeks\/[\d-]+\/recommendations$/.test(url.pathname):
        return json({ recommendations: [] });
      default:
        return json({ error: "not mocked" }, 404);
    }
  });
  return calls;
}
