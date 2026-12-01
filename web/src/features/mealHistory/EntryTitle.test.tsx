import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { HistoryEntryWire } from "../../../../shared/mealHistory";
import { renderAt } from "../../test/render";
import { EntryThumb } from "./EntryThumb";
import { EntryLink, EntryTitle } from "./EntryTitle";

const sandwiches = { id: "r1", title: "Bacon and Egg Breakfast Sandwiches", icon: "🥪", imageUrl: null };
const entry = (over: Partial<HistoryEntryWire>): HistoryEntryWire => ({
  date: "2026-11-24",
  meal: "breakfast",
  status: "eaten",
  confirmed: true,
  plannedKind: "recipe",
  plannedRecipeId: "r1",
  plannedText: null,
  plannedTitle: sandwiches.title,
  recipeId: "r1",
  freeText: null,
  rating: null,
  note: null,
  loggedBy: null,
  recipe: sandwiches,
  ...over,
});

const row = (e: HistoryEntryWire) =>
  renderAt(
    <EntryLink entry={e}>
      <EntryThumb entry={e} />
      <EntryTitle entry={e} />
    </EntryLink>,
  );

describe("EntryLink", () => {
  it("links an eaten recipe's thumbnail and title to the recipe", () => {
    const { container } = row(entry({}));
    const link = screen.getByRole("link", { name: sandwiches.title });
    expect(link).toHaveAttribute("href", "/recipes/r1");
    expect(link).toContainElement(container.querySelector('[aria-hidden="true"]') as HTMLElement);
    expect(container.querySelectorAll("a")).toHaveLength(1);
  });

  it("shows an ate-out as Ate out, with the planned recipe as plain text", () => {
    const { container } = row(entry({ status: "ate_out", recipeId: null, recipe: null }));
    expect(screen.getByText("Ate out")).toBeInTheDocument();
    expect(screen.getByText(`planned: ${sandwiches.title}`)).toBeInTheDocument();
    expect(container.querySelector("a")).toBeNull();
  });

  it("doesn't link a skipped meal or a typed meal", () => {
    const skipped = row(entry({ status: "skipped", recipeId: null, recipe: null }));
    expect(screen.getByText("Skipped")).toBeInTheDocument();
    expect(skipped.container.querySelector("a")).toBeNull();
    skipped.unmount();

    const typed = row(entry({ plannedKind: "custom", plannedRecipeId: null, plannedText: "tacos", plannedTitle: "tacos", recipeId: null, recipe: null }));
    expect(screen.getByText("tacos")).toBeInTheDocument();
    expect(typed.container.querySelector("a")).toBeNull();
  });
});
