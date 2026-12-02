import { expect, test, type Locator } from "@playwright/test";

import { mockApi, recipe } from "./mockApi";

async function rightEdgeInside(inner: Locator, outer: Locator) {
  const a = (await inner.boundingBox())!;
  const b = (await outer.boundingBox())!;
  return a.x + a.width <= b.x + b.width;
}

for (const width of [360, 412]) {
  test(`History's ••• stays inside its card at ${width}px`, async ({ page }) => {
    await mockApi(page);
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/history");
    const list = page.locator("section ul").first();
    const menus = list.getByRole("button", { name: /^Change / });
    await expect(menus).toHaveCount(3);
    for (const menu of await menus.all()) expect(await rightEdgeInside(menu, list)).toBe(true);
  });

  test(`Log's Planned / Out / Other stay inside the card at ${width}px`, async ({ page }) => {
    await mockApi(page, { now: new Date("2026-12-01T20:40:00-05:00") });
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/today");
    await expect(page.getByRole("heading", { name: "How did today go?" })).toBeVisible();
    const groups = page.getByRole("radiogroup");
    await expect(groups).toHaveCount(3);
    for (const group of await groups.all()) expect(await rightEdgeInside(group, page.locator("main"))).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
}

test("an eaten recipe's title opens it; an ate-out shows what was planned", async ({ page }) => {
  await mockApi(page);
  await page.goto("/history");
  const ateOut = page.getByRole("listitem").filter({ hasText: `planned: ${recipe.title}` });
  await expect(ateOut).toContainText(/^Ate out\w{3} · Breakfast · planned: /);
  expect(await ateOut.getByText("Ate out").count()).toBe(1);
  await expect(page.getByRole("link", { name: "Grandma'sFamousSlowCookerTurkeyChili" })).toHaveCount(0);
  await page.getByRole("link", { name: recipe.title }).click();
  await expect(page).toHaveURL(`/recipes/${recipe.id}`);
});

test("at 1280px the ••• menu on a card's last row isn't clipped by the card", async ({ page }) => {
  await mockApi(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/history");
  const list = page.locator("section ul").first();
  await list.getByRole("button", { name: /^Change / }).last().click();
  const menu = page.getByRole("menu");
  const items = menu.getByRole("menuitemcheckbox");
  await expect(items.first()).toBeVisible();
  const last = (await items.last().boundingBox())!;
  const hit = await page.evaluate(([x, y]) => document.elementFromPoint(x!, y!)?.closest('[role="menu"]') !== null, [last.x + last.width / 2, last.y + last.height / 2]);
  expect(hit).toBe(true);
  expect(last.y + last.height).toBeLessThanOrEqual(800);
});
