import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { RecipeSummary } from "../../../../shared/schema";
import { renderAt } from "../../test/render";
import { RecipeCard } from "./RecipeCard";

const eggBites: RecipeSummary = {
  id: "0b7d3c1e-2f4a-4c5b-9d6e-7f8a9b0c1d2e",
  title: "Egg bites",
  description: null,
  icon: null,
  imageUrl: null,
  servings: 6,
  prepMinutes: 10,
  cookMinutes: 25,
  tags: ["breakfast", "high-protein", "make-ahead", "suggested"],
  updatedAt: 1,
  ingredientCount: 5,
};

function cardPills() {
  const link = screen.getByRole("link", { name: /egg bites/i });
  return [...link.querySelectorAll("span.rounded-full")].map((el) => el.textContent);
}

describe("RecipeCard", () => {
  it("shows Suggested among the three tags even when it is the fourth tag", () => {
    renderAt(<RecipeCard recipe={eggBites} />, { path: "/recipes" });
    expect(cardPills()).toEqual(["Suggested", "Breakfast", "High protein"]);
  });

  it("shows the first three tags in order when the recipe isn't suggested", () => {
    renderAt(<RecipeCard recipe={{ ...eggBites, tags: ["breakfast", "high-protein", "make-ahead", "fast"] }} />, {
      path: "/recipes",
    });
    expect(cardPills()).toEqual(["Breakfast", "High protein", "Make ahead"]);
  });
});
