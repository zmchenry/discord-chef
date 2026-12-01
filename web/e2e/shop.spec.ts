import { expect, test } from "@playwright/test";

import { mockApi } from "./mockApi";

const WEEK = "2026-11-29";

test("Liz builds the Walmart order, and what Walmart didn't have goes on the Publix trip", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const calls = await mockApi(page);
  await page.goto(`/shop?week=${WEEK}`);

  const walmart = page.getByRole("tab", { name: /Walmart order/ });
  const publix = page.getByRole("tab", { name: /Publix trip/ });
  await expect(walmart).toHaveAttribute("aria-selected", "true");
  await expect(walmart).toContainText("5 to add");
  await expect(publix).toContainText("1 to get");
  await expect(page.getByRole("group", { name: "Sort list" })).toHaveCount(0);
  await expect(page.getByRole("combobox")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Already have · 3/ })).toBeVisible();
  const main = (await page.locator("main").boundingBox())!;
  expect((await page.getByRole("button", { name: /Already have · 3/ }).boundingBox())!.width).toBeLessThanOrEqual(main.width);

  await expect(page.getByRole("link", { name: "Find Bell peppers at Walmart" })).toHaveAttribute(
    "href",
    "https://www.walmart.com/search?q=bell%20peppers",
  );

  await page.getByRole("button", { name: "Copy list" }).click();
  await expect(page.getByRole("status")).toHaveText("Copied 5 items");
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied.split("\n\n")[0]).toBe("Walmart order, Nov 29 – Dec 5 (5)");
  expect(copied).toContain("Produce\nBell peppers, 5\nGarlic, 4 cloves");

  for (const name of ["Bell peppers", "Garlic", "Bagels"]) await page.getByText(name, { exact: true }).click();
  await expect(page.getByRole("button", { name: /In the order · 3/ })).toBeVisible();
  await expect(walmart).toContainText("2 to add");
  expect(calls.checked.map((c) => c.checked)).toEqual([true, true, true]);

  await page.getByRole("button", { name: "Done with the order" }).click();
  const sheet = page.getByRole("dialog", { name: "2 aren't in the Walmart order" });
  await expect(sheet.getByText("Chili crisp, Soba noodles")).toBeVisible();
  await sheet.getByRole("button", { name: "Get them at Publix this week" }).click();
  expect(calls.moved).toEqual([{ items: [{ id: 103, storeId: 2 }, { id: 104, storeId: 2 }], remember: false }]);
  await expect(walmart).toContainText("done");
  await expect(publix).toContainText("3 to get");

  await publix.click();
  await expect(page.getByRole("region", { name: "Deli" }).getByText("Sliced deli turkey")).toBeVisible();
  await expect(page.getByRole("region", { name: "Pantry" }).getByText("Soba noodles")).toBeVisible();
  await expect(page.getByRole("link", { name: /^Find / })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Copy list" })).toHaveCount(0);

  await page.reload();
  await expect(page.getByRole("tab", { name: /Publix trip/ })).toHaveAttribute("aria-selected", "true");
});

test("Which store shows where each item goes every week, and a this-week move as a note", async ({ page }) => {
  const calls = await mockApi(page);
  await page.goto(`/shop?week=${WEEK}`);
  await page.getByText("Bell peppers", { exact: true }).click();
  await page.getByRole("button", { name: "Done with the order" }).click();
  await page.getByRole("button", { name: "Get them at Publix this week" }).click();
  await expect(page.getByRole("tab", { name: /Publix trip/ })).toContainText("5 to get");

  await page.getByRole("button", { name: "More actions" }).click();
  await page.getByRole("menuitem", { name: /Which store/ }).click();
  const sheet = page.getByRole("dialog", { name: "Which store" });
  await expect(sheet.getByRole("region")).toHaveText([/^Publix · 1/, /^Walmart · 5/]);
  const publix = sheet.getByRole("region", { name: "At Publix" });
  await expect(publix.getByText("Sliced deli turkey")).toBeVisible();
  await expect(publix.getByText("Chili crisp")).toHaveCount(0);
  const chili = sheet.getByRole("button", { name: "Move Chili crisp to Publix" });
  await expect(chili).toContainText("3 tbsp · Publix this week");
  await expect(sheet.getByRole("button", { name: "Move Bell peppers to Publix" })).not.toContainText("this week");

  await chili.click();
  expect(calls.moved.at(-1)).toEqual({ items: [{ id: 103, storeId: 2 }], remember: true });
  await expect(sheet.getByRole("region")).toHaveText([/^Publix · 2/, /^Walmart · 4/]);
  const remembered = publix.getByRole("button", { name: "Move Chili crisp to Walmart" });
  await expect(remembered).toBeVisible();
  await expect(remembered).not.toContainText("this week");
});
