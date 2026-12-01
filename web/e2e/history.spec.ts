import { expect, test, type Locator } from "@playwright/test";

import { mockApi, recipe } from "./mockApi";

test.beforeEach(async ({ page }) => {
  await mockApi(page);
});

async function rightEdgeInside(inner: Locator, outer: Locator) {
  const a = (await inner.boundingBox())!;
  const b = (await outer.boundingBox())!;
  return a.x + a.width <= b.x + b.width;
}

for (const width of [360, 412]) {
  test(`History's ••• stays inside its card at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/history");
    const list = page.locator("section ul").first();
    const menus = list.getByRole("button", { name: /^Change / });
    await expect(menus).toHaveCount(3);
    for (const menu of await menus.all()) expect(await rightEdgeInside(menu, list)).toBe(true);
  });

  test(`the check-in card's buttons stay inside it at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/week");
    const card = page.getByRole("region", { name: "How did it go?" });
    const rows = card.getByRole("listitem");
    await expect(rows).toHaveCount(2);
    for (const row of await rows.all())
      for (const button of await row.getByRole("button").all()) expect(await rightEdgeInside(button, row)).toBe(true);
  });
}

test("an eaten recipe's title opens it; an ate-out shows what was planned", async ({ page }) => {
  await page.goto("/history");
  const ateOut = page.getByRole("listitem").filter({ hasText: `planned: ${recipe.title}` });
  await expect(ateOut).toContainText(/^Ate out\w{3} · Breakfast · planned: /);
  expect(await ateOut.getByText("Ate out").count()).toBe(1);
  await expect(page.getByRole("link", { name: "Grandma'sFamousSlowCookerTurkeyChili" })).toHaveCount(0);
  await page.getByRole("link", { name: recipe.title }).click();
  await expect(page).toHaveURL(`/recipes/${recipe.id}`);
});
