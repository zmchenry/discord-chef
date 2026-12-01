import { expect, test, type Page, type Route } from "@playwright/test";

import type { BreakfastLunchSettings, BreakfastOption, BreakfastOptions, FillBreakfastLunchResponse } from "../../shared/guidedDinners";
import type { WeekSlot, WeekView } from "../../shared/planningApi";
import { mockApi, recipe } from "./mockApi";

const W = "2026-12-06";
const DATES = Array.from({ length: 7 }, (_, i) => new Date(Date.parse(`${W}T00:00:00Z`) + i * 86_400_000).toISOString().slice(0, 10));
const opt = (id: string, title: string, over: Partial<BreakfastOption> = {}): BreakfastOption => ({
  id,
  title,
  icon: null,
  minutes: 5,
  makeAhead: false,
  lastHad: null,
  ...over,
});
const WEEKDAY = [
  opt("b1", "Freezer Breakfast Burritos", { makeAhead: true, minutes: 45 }),
  opt("b2", "Egg Bites", { makeAhead: true, minutes: 30 }),
  opt("b3", "Breakfast Quesadilla", { minutes: 8 }),
  opt("b4", "Overnight Oats", { minutes: 1 }),
  opt("b5", "Yogurt with Granola and Honey", { minutes: 3, lastHad: "2026-11-20" }),
  opt("b6", "Bagel and Cream Cheese", { minutes: 3, lastHad: "2026-12-01" }),
];
const WEEKEND = [opt("w1", "Biscuits and Gravy", { minutes: 30 }), opt("w2", "Copycat Chick-fil-A Bowl", { minutes: 25 })];
const ALL = new Map([...WEEKDAY, ...WEEKEND].map((o) => [o.id, o]));

const slot = (date: string, meal: WeekSlot["meal"], kind: WeekSlot["kind"], recipeId: string | null, source: WeekSlot["source"] = "auto"): WeekSlot => {
  const o = recipeId ? ALL.get(recipeId) : undefined;
  return {
    date,
    meal,
    kind,
    recipeId,
    recipe: recipeId ? { id: recipeId, title: o?.title ?? recipe.title, icon: null, totalMinutes: o?.minutes ?? 40 } : null,
    freeText: null,
    linkUrl: null,
    source,
    locked: false,
  };
};

async function plannedWeek(page: Page) {
  let week: WeekView = {
    id: W,
    status: "draft",
    changedSinceFinish: false,
    days: DATES.map((date, weekday) => ({ date, weekday, theme: null, constraints: [], events: [] })),
    slots: DATES.slice(0, 6).map((d) => slot(d, "dinner", "recipe", recipe.id, "manual")),
    summary: { filled: 6, total: 21, estCostCents: null, shared: [] },
    calendar: "ok",
    calendarFetchedAt: Date.now(),
    clashes: [],
  };
  const fills: unknown[] = [];
  const set = (s: WeekSlot) => {
    week = { ...week, slots: [...week.slots.filter((x) => !(x.date === s.date && x.meal === s.meal)), s] };
  };
  const picks = ["w1", "b1", "b2", "b3", "b4", "b5", "w2"];
  await page.route(`**/api/weeks/${W}**`, async (route: Route) => {
    const url = new URL(route.request().url());
    const method = route.request().method();
    if (url.pathname === `/api/weeks/${W}`) return route.fulfill({ json: week });
    if (url.pathname.endsWith("/breakfast-options")) return route.fulfill({ json: { weekday: WEEKDAY, weekend: WEEKEND } satisfies BreakfastOptions });
    if (url.pathname.endsWith("/fill-breakfast-lunch")) {
      const body = route.request().postDataJSON() as { make?: string; shuffle?: boolean };
      fills.push(body);
      DATES.forEach((d, i) => {
        const has = (meal: string) => week.slots.some((s) => s.date === d && s.meal === meal);
        if (body.make === d) set(slot(d, "breakfast", "recipe", "b6"));
        else if (!has("breakfast")) set(slot(d, "breakfast", "recipe", picks[i]!));
        if (!body.make && !body.shuffle && !has("lunch")) set(slot(d, "lunch", i === 1 ? "leftovers" : "recipe", i === 1 ? null : recipe.id));
      });
      return route.fulfill({ json: { week, filled: 14, leftoversFrom: {} } satisfies FillBreakfastLunchResponse });
    }
    if (method === "PUT" && /\/slots\/[\d-]+\/\w+$/.test(url.pathname)) {
      const [, , , , , date, meal] = url.pathname.split("/");
      const body = route.request().postDataJSON() as { kind: WeekSlot["kind"]; recipeId: string | null };
      set(slot(date!, meal as WeekSlot["meal"], body.kind, body.recipeId, "manual"));
      return route.fulfill({ json: week });
    }
    return route.fallback();
  });
  await page.route("**/api/settings/breakfast-lunch", (route) =>
    route.fulfill({
      json: {
        weekdayBreakfasts: WEEKDAY,
        weekendBreakfasts: WEEKEND,
        outDays: [],
        breakfastsAreDefault: false,
        lunchStaples: [],
        staplesIsDefault: true,
      } satisfies BreakfastLunchSettings,
    }),
  );
  return fills;
}

test("the breakfast step: weekday picks, a morning out, Make puts one back, and lunches next", async ({ page }) => {
  await mockApi(page);
  const fills = await plannedWeek(page);
  await page.clock.setFixedTime(new Date("2026-11-29T14:00:00-05:00"));
  await page.goto("/today");
  await page.getByRole("button", { name: "Pick Saturday" }).click();
  await page.getByRole("button", { name: "Skip for now" }).click();

  await expect(page.getByRole("heading", { name: "Breakfasts" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Mon breakfast: Freezer Breakfast Burritos. Change" })).toContainText("Made ahead");
  await expect(page.getByRole("button", { name: "Fri breakfast: Yogurt with Granola and Honey. Change" })).toContainText("3 min");

  const wed = page.getByRole("radiogroup", { name: "Wed breakfast" });
  await wed.getByRole("radio", { name: "Out" }).click();
  await expect(page.getByRole("button", { name: "Wed breakfast: Out. Change" })).toBeVisible();
  await expect(wed.getByRole("radio", { name: "Out" })).toHaveAttribute("aria-checked", "true");

  await wed.getByRole("radio", { name: "Make" }).click();
  await expect(page.getByRole("button", { name: "Wed breakfast: Bagel and Cream Cheese. Change" })).toBeVisible();
  expect(fills).toContainEqual({ make: DATES[3] });

  await page.getByRole("button", { name: "Thu breakfast: Overnight Oats. Change" }).click();
  const sheet = page.getByRole("dialog", { name: "Thursday breakfast" });
  await expect(sheet.getByRole("button", { name: /^Yogurt with Granola and Honey/ })).toContainText("Friday this week");
  await sheet.getByRole("button", { name: /^Bagel and Cream Cheese/ }).click();
  await expect(page.getByRole("button", { name: "Thu breakfast: Bagel and Cream Cheese. Change" })).toBeVisible();

  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Lunches" })).toBeVisible();
});

test("settings: usually-out days and the two lists save together", async ({ page }) => {
  await mockApi(page);
  let saved: unknown = null;
  await page.route("**/api/settings/breakfast-lunch", async (route) => {
    const body = {
      weekdayBreakfasts: WEEKDAY,
      weekendBreakfasts: WEEKEND,
      outDays: [],
      breakfastsAreDefault: true,
      lunchStaples: [],
      staplesIsDefault: true,
    } satisfies BreakfastLunchSettings;
    if (route.request().method() === "PUT") saved = route.request().postDataJSON();
    return route.fulfill({ json: body });
  });
  await page.goto("/more/breakfast-lunch");
  await expect(page.getByText("Not saved yet: these come from your recipes' tags.")).toBeVisible();
  await page.getByRole("button", { name: "Usually out on Wednesday" }).click();
  await page.getByRole("button", { name: "Remove Overnight Oats" }).click();
  await page.getByRole("button", { name: "Save" }).click();
  await expect.poll(() => saved).toEqual({
    weekdayBreakfasts: ["b1", "b2", "b3", "b5", "b6"],
    weekendBreakfasts: ["w1", "w2"],
    outDays: [3],
    lunchStaples: [],
  });
});
