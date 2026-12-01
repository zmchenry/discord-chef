import { expect, test, type Page } from "@playwright/test";

import { mockApi, recipe } from "./mockApi";

// Runs at Pixel 7 size (playwright.config.ts) against the production build
// served by `vite preview`, with /api mocked in the browser.

test.beforeEach(async ({ page }) => {
  await mockApi(page);
});

// Every visible interactive element must be at least 44x44 CSS px.
async function smallTargets(page: Page) {
  return page.evaluate(() => {
    const selector = 'a[href], button, input:not([type="hidden"]), textarea, select, [role="button"], [tabindex]:not([tabindex="-1"])';
    return Array.from(document.querySelectorAll<HTMLElement>(selector))
      .filter((el) => {
        const r = el.getBoundingClientRect();
        const style = getComputedStyle(el);
        // Inline targets inside running text (technique words) are exempt, as WCAG allows.
        return r.width > 0 && r.height > 0 && style.visibility !== "hidden" && !el.closest(".sr-only") && !el.hasAttribute("data-inline-target");
      })
      .map((el) => {
        const r = el.getBoundingClientRect();
        return { el: el.outerHTML.slice(0, 80), w: Math.round(r.width), h: Math.round(r.height) };
      })
      .filter(({ w, h }) => w < 44 || h < 44);
  });
}

test("opens on today, with the four-tab bar", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/today$/);
  const nav = page.getByRole("navigation", { name: "Main" });
  await expect(nav).toBeVisible();
  await expect(nav.getByRole("link")).toHaveText(["Today", "Week", "Recipes", "Shop"]);
  await expect(nav.getByRole("link", { name: "Today" })).toHaveAttribute("aria-current", "page");

  // Pinned to the bottom of the viewport.
  const box = await nav.boundingBox();
  const viewport = page.viewportSize()!;
  expect(Math.round(box!.y + box!.height)).toBe(viewport.height);
});

test("tabs navigate, and recipes load from the API", async ({ page }) => {
  await page.goto("/week");
  const nav = page.getByRole("navigation", { name: "Main" });

  await nav.getByRole("link", { name: "Recipes" }).click();
  await expect(page.getByRole("heading", { name: "Recipes", level: 1 })).toBeVisible();
  const row = page.getByRole("link", { name: /sheet-pan chicken fajitas/i });
  await expect(row).toBeVisible();
  await expect(row).toContainText("40 min");

  await row.click();
  await expect(page).toHaveURL(`/recipes/${recipe.id}`);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Sheet-pan chicken fajitas");
  await expect(page.getByText(/bell pepper/i)).toBeVisible();

  await nav.getByRole("link", { name: "Shop" }).click();
  await expect(page.getByRole("heading", { name: "Shopping" })).toBeVisible();
  await nav.getByRole("link", { name: "Today" }).click();
  await page.getByRole("link", { name: "More" }).click();
  await expect(page.getByText("dev@example.com")).toBeVisible();
});

for (const path of ["/today", "/week", "/recipes", `/recipes/${recipe.id}`, "/recipes/new", "/shop", "/more"]) {
  test(`touch targets are at least 44px on ${path}`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("navigation", { name: "Main" })).toBeVisible();
    await page.waitForLoadState("networkidle");
    expect(await smallTargets(page)).toEqual([]);
  });
}

test("plans a meal without a recipe", async ({ page }) => {
  await page.goto("/week");
  const thursday = page.getByRole("heading", { level: 2, name: /^Thu/ }).locator("xpath=../..");
  await expect(thursday).toContainText("tacos");
  await expect(thursday).toContainText("No recipe yet");

  await thursday.getByRole("button", { name: "Add breakfast" }).click();
  await page.getByPlaceholder("Search recipes, or type a meal").fill("pizza night");
  const oneTap = page.getByRole("button", { name: "Add “pizza night” without a recipe" });
  const suffix = oneTap.getByText("no recipe");
  await expect(suffix).toBeVisible();
  const buttonBox = (await oneTap.boundingBox())!;
  const suffixBox = (await suffix.boundingBox())!;
  expect(suffixBox.x).toBeGreaterThanOrEqual(buttonBox.x);
  expect(suffixBox.x + suffixBox.width).toBeLessThanOrEqual(buttonBox.x + buttonBox.width);
  const nameCut = await oneTap.getByText("pizza night").evaluate((el) => el.scrollWidth > el.clientWidth);
  expect(nameCut).toBe(false);
  const search = page.getByPlaceholder("Search recipes, or type a meal");
  const noOverflow = () =>
    page.evaluate(() => {
      const root = document.documentElement;
      const sheet = [...document.querySelectorAll("div")].find((d) => d.scrollHeight > d.clientHeight && getComputedStyle(d).overflowY === "auto");
      return root.scrollWidth <= root.clientWidth && (!sheet || sheet.scrollWidth <= sheet.clientWidth);
    });
  await search.fill("grandma's sunday pot roast with all the trimmings");
  const longTap = page.getByRole("button", { name: /^Add “grandma's .* without a recipe$/ });
  const longBox = (await longTap.boundingBox())!;
  const longSuffix = (await longTap.getByText("no recipe").boundingBox())!;
  const viewportWidth = page.viewportSize()!.width;
  expect(await noOverflow()).toBe(true);
  expect(longBox.x + longBox.width).toBeLessThanOrEqual(viewportWidth);
  expect(longSuffix.x + longSuffix.width).toBeLessThanOrEqual(longBox.x + longBox.width);
  const withLink = (await page.getByRole("button", { name: "With a link" }).boundingBox())!;
  expect(withLink.x + withLink.width).toBeLessThanOrEqual(viewportWidth);
  expect(await longTap.getByText(/^grandma's/).evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
  await page.getByRole("button", { name: "With a link" }).click();
  expect(await noOverflow()).toBe(true);
  await page.getByLabel("Name").fill("pizza night");
  await page.getByLabel("Link").fill("");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(thursday).toContainText("pizza night");

  await thursday.getByRole("button", { name: /^Dinner: tacos/ }).click();
  await expect(page.getByRole("link", { name: "Open link" })).toBeVisible();
  expect(await smallTargets(page)).toEqual([]);

  await page.keyboard.press("Escape");
  await thursday.getByRole("button", { name: "Add lunch" }).click();
  await page.getByPlaceholder("Search recipes, or type a meal").fill("soup");
  expect(await smallTargets(page)).toEqual([]);
  await page.getByRole("button", { name: "With a link" }).click();
  await expect(page.getByRole("form", { name: "Without a recipe" })).toBeVisible();
  expect(await smallTargets(page)).toEqual([]);
});

test("turns a typed meal into a recipe", async ({ page }) => {
  await page.goto("/week");
  const thursday = page.getByRole("heading", { level: 2, name: /^Thu/ }).locator("xpath=../..");
  await thursday.getByRole("button", { name: /^Dinner: tacos/ }).click();
  await page.getByRole("button", { name: "Make this a recipe" }).click();

  await expect(page).toHaveURL("/recipes/new");
  await expect(page.getByLabel("Title", { exact: true })).toHaveValue("tacos");
  await page.getByRole("button", { name: "Save recipe" }).click();

  await expect(page).toHaveURL(/\/week\?week=[\d-]+$/);
  await expect(thursday).toContainText("Tacos");
  await expect(thursday).not.toContainText("No recipe yet");
});

test("form inputs use at least 16px text and have labels", async ({ page }) => {
  await page.goto("/recipes/new");
  const fields = page.locator("input, textarea");
  const count = await fields.count();
  expect(count).toBeGreaterThan(0);
  for (let i = 0; i < count; i++) {
    const field = fields.nth(i);
    const size = await field.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    expect(size).toBeGreaterThanOrEqual(16);
    const labelled = await field.evaluate(
      (el) => (el as HTMLInputElement).labels!.length > 0 || el.hasAttribute("aria-label"),
    );
    expect(labelled).toBe(true);
  }
});

test("links the web app manifest and serves it", async ({ page, request }) => {
  await page.goto("/");
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute("href", "/manifest.webmanifest");
  const manifest = await (await request.get("/manifest.webmanifest")).json();
  expect(manifest).toMatchObject({ name: "Chef", short_name: "Chef", display: "standalone", start_url: "/" });
  expect(manifest.icons.map((i: { purpose: string }) => i.purpose)).toContain("maskable");
  for (const icon of manifest.icons) {
    expect((await request.get(icon.src)).status(), icon.src).toBe(200);
  }
});
