import { expect, test } from "@playwright/test";

import { mockApi } from "./mockApi";

const SUNDAY = new Date("2026-11-29T15:00:00-05:00");
const NEXT = "2026-12-06";

test("the Week tab's review card: quiet rows, one sheet of choices per row", async ({ page }) => {
  const calls = await mockApi(page, { full: true });
  await page.clock.setFixedTime(SUNDAY);
  await page.goto(`/week?week=${NEXT}`);

  await expect(page.getByText("Groceries · 0 of 2 recipes")).toBeVisible();
  await expect(page.getByRole("button", { name: "Review groceries" })).toHaveCount(0);
  const chicken = page.getByRole("button", { name: "Rotisserie chicken: Get. Change" });
  await expect(chicken).toBeVisible();
  await expect(page.getByRole("button", { name: /^(Have|Skip|Swap)$/ })).toHaveCount(0);

  await page.getByRole("button", { name: "Zucchini: Get. Change" }).click();
  const sheet = page.getByRole("dialog", { name: "Zucchini" });
  await expect(sheet.getByText("Also in Thu, Thai Peanut Coconut Chicken. This decides it for both.")).toBeVisible();
  await sheet.getByRole("button", { name: /^Have/ }).click();
  await expect(sheet).toHaveCount(0);
  expect(calls.choices).toEqual([[{ key: "n:zucchini", choice: "have" }]]);
  await expect(page.getByRole("button", { name: "Zucchini: Get. Change" })).toHaveCount(0);

  await page.getByRole("button", { name: /^Keep going/ }).click();
  const review = page.getByRole("dialog", { name: "Chicken and Zucchini Bake" });
  await expect(review.getByRole("button", { name: "Zucchini: Have. Change" })).toBeVisible();
  await expect(review.getByRole("button", { name: "Butter: Have. Change" })).toBeVisible();

  await review.getByRole("button", { name: "Sour cream: Get. Change" }).click();
  const swap = page.getByRole("dialog", { name: "Sour cream" });
  await swap.getByRole("button", { name: /^Swap/ }).click();
  await swap.getByLabel("Buy instead, this week").fill("Greek yogurt");
  await swap.getByRole("button", { name: "Swap for Greek yogurt" }).click();
  await expect(review.getByRole("button", { name: "Sour cream: Greek yogurt. Change" })).toBeVisible();

  await review.getByRole("button", { name: "Next: Thai Peanut Coconut Chicken" }).click();
  expect(calls.choices.at(-1)).toEqual([
    { key: "n:rotisserie chicken", choice: "get" },
    { key: "n:stuffing mix", choice: "get" },
    { key: "n:butter", choice: "have" },
  ]);
  const thai = page.getByRole("dialog", { name: "Thai Peanut Coconut Chicken" });
  await expect(thai.getByText("decided Sun, Chicken and Zucchini Bake")).toBeVisible();
  await expect(thai.getByText("Always on hand:")).toBeVisible();
  await thai.getByRole("button", { name: "Build the list" }).click();
  await expect(page).toHaveURL(`/shop?week=${NEXT}`);
  expect(calls.finished).toEqual([NEXT]);
  expect(calls.choices.at(-1)).toEqual([
    { key: "n:chicken breast", choice: "get" },
    { key: "n:cilantro", choice: "get" },
  ]);
});

test("Today on a Sunday with next week's dinners picked hands off to the review", async ({ page }) => {
  await mockApi(page, { full: true });
  await page.clock.setFixedTime(SUNDAY);
  await page.goto("/today");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Groceries for next week");
  await expect(page.getByRole("link", { name: /Chicken and Zucchini Bake/ })).toBeVisible();
  await page.getByRole("link", { name: "Review groceries" }).click();
  await expect(page).toHaveURL(`/week?week=${NEXT}&review=1`);
  await expect(page.getByRole("dialog", { name: "Chicken and Zucchini Bake" })).toBeVisible();
});

test("after the review, the card says once which dinner came off and what left the list", async ({ page }) => {
  const calls = await mockApi(page, { reviewed: true });
  await page.clock.setFixedTime(SUNDAY);
  await page.goto(`/week?week=${NEXT}`);
  await expect(page.getByRole("link", { name: /Groceries reviewed/ })).toBeVisible();
  const line = page.getByText("Tacos came off Tuesday. Lean ground beef, taco seasoning and romaine lettuce left the list.");
  await expect(line).toBeVisible();
  await expect.poll(() => calls.seenCameOff).toBe(1);

  await page.reload();
  await expect(page.getByRole("link", { name: /Groceries reviewed/ })).toBeVisible();
  await expect(line).toHaveCount(0);
});
