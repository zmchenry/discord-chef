import { expect, test } from "@playwright/test";

import { mockApi, recipe } from "./mockApi";

// The mock week (e2e/mockApi.ts) for any Sunday: Tue a recipe with steps,
// Thu a typed meal (tacos), Sat eat out; every other dinner open.
const at = (iso: string) => new Date(iso);

test("Tuesday 17:00 is cook: tonight's recipe at the planned servings", async ({ page }) => {
  await mockApi(page);
  await page.clock.setFixedTime(at("2026-12-01T17:00:00-05:00"));
  await page.goto("/today");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(`Tonight: ${recipe.title}`);
  await expect(page.getByText("Tuesday · Taco Tuesday")).toBeVisible();
  await expect(page.getByRole("link", { name: "Start cooking" })).toHaveAttribute("href", `/recipes/${recipe.id}/cook?servings=2`);
  await expect(page.getByRole("heading", { name: "What you need" })).toBeVisible();
  await expect(page.getByText("Chicken thighs ¾ lb")).toBeVisible();
  await expect(page.getByRole("button", { name: "Nothing yet · Pick" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Friday has no dinner yet/ })).toBeVisible();
});

test("Thursday 17:00 with a typed dinner offers its link and Make this a recipe", async ({ page }) => {
  await mockApi(page);
  await page.clock.setFixedTime(at("2026-12-03T17:00:00-05:00"));
  await page.goto("/today");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Tonight: tacos");
  await expect(page.getByRole("link", { name: "instagram.com" })).toHaveAttribute("href", "https://www.instagram.com/reel/abc/");
  await page.getByRole("button", { name: "Make this a recipe" }).click();
  await expect(page).toHaveURL("/recipes/new");
});

test("Wednesday 14:00 with tonight open is plan, and Pick opens the flow at Wednesday", async ({ page }) => {
  await mockApi(page);
  await page.clock.setFixedTime(at("2026-12-02T14:00:00-05:00"));
  await page.goto("/today");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Plan this week");
  await expect(page.getByText(/3 of 7 dinners picked/)).toBeVisible();
  await expect(page.getByRole("button", { name: /^Monday/ })).toBeDisabled();
  await page.getByRole("button", { name: "Pick Wednesday" }).click();
  await expect(page.getByRole("heading", { name: "Wednesday dinner" })).toBeVisible();
});

test("Sunday 14:00 plans next week", async ({ page }) => {
  await mockApi(page);
  await page.clock.setFixedTime(at("2026-11-29T14:00:00-05:00"));
  await page.goto("/today");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Plan next week");
  await expect(page.getByText(/Dec 6 – Dec 12/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Pick Sunday" })).toBeVisible();
});

test("Tuesday 20:40 is log: Out under breakfast, a snack, then done", async ({ page }) => {
  const calls = await mockApi(page);
  await page.clock.setFixedTime(at("2026-12-01T20:40:00-05:00"));
  await page.goto("/today");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("How did today go?");

  const breakfast = page.getByRole("radiogroup", { name: "Breakfast" });
  await expect(breakfast.getByRole("radio", { name: "None" })).toHaveAttribute("aria-checked", "true");
  await breakfast.getByRole("radio", { name: "Out" }).click();
  await page.getByLabel("What you had out for breakfast").fill("Iced latte, egg wrap");
  await page.getByRole("button", { name: "Make again" }).click();
  await page.getByLabel("Anything else?").fill("2 beers");
  await page.getByRole("button", { name: "Save today" }).click();

  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Today's logged");
  expect(calls.logged).toEqual([
    { date: "2026-12-01", meal: "breakfast", status: "ate_out" },
    { date: "2026-12-01", meal: "dinner", status: "eaten", rating: 1 },
  ]);
  expect(calls.parsed).toEqual([
    { text: "Iced latte, egg wrap", meal: "breakfast" },
    { text: "2 beers", meal: "snack" },
  ]);
  expect(calls.saved.map((s) => [s.people, s.items.map((i) => `${i.meal}:${i.label}`)])).toEqual([
    [["Zach"], ["breakfast:Iced latte", "breakfast:egg wrap"]],
    [["Zach"], ["snack:2 beers"]],
  ]);
  await expect(page.getByText("Tomorrow")).toBeVisible();

  await page.getByRole("button", { name: "Change today" }).click();
  await expect(page.getByRole("radiogroup", { name: "Breakfast" }).getByRole("radio", { name: "Out" })).toHaveAttribute("aria-checked", "true");
});

test("Log needs text for Other", async ({ page }) => {
  await mockApi(page);
  await page.clock.setFixedTime(at("2026-12-01T21:00:00-05:00"));
  await page.goto("/today");
  await page.getByRole("radiogroup", { name: "Dinner" }).getByRole("radio", { name: "Other" }).click();
  await page.getByRole("button", { name: "Save today" }).click();
  await expect(page.getByRole("alert")).toHaveText("Say what you had for dinner instead.");
});

test("the Week tab: past empty dinners don't ask to plan, and the lock lives in the slot sheet", async ({ page }) => {
  await mockApi(page);
  await page.clock.setFixedTime(at("2026-12-05T10:00:00-05:00"));
  await page.goto("/week");
  const sticky = page.getByRole("button", { name: "Fill breakfasts & lunches" });
  await expect(sticky).toBeVisible();
  await expect(page.getByRole("button", { name: "Plan dinners" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^(Lock|Unlock) / })).toHaveCount(0);
  await expect(page.getByText(/\d+\/21 planned/)).toHaveCount(0);
  await expect(page.getByText("Soccer 5:30–7")).toBeVisible();

  await page.getByRole("button", { name: "More actions" }).click();
  await expect(page.getByRole("menuitem")).toHaveText(["Replan week", "Build the list without reviewing"]);
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: /^Dinner: Eat out/ }).click();
  const lock = page.getByRole("button", { name: /Lock this meal/ });
  await expect(lock).toHaveAttribute("aria-pressed", "false");
  await lock.click();
  await expect(page.getByRole("button", { name: /Locked/ })).toHaveAttribute("aria-pressed", "true");
});
