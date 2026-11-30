import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { renderAt } from "../../test/render";
import type { ScratchItem } from "./model";
import { SlotCard } from "./SlotCard";

const item = (over: Partial<ScratchItem>): ScratchItem => ({
  key: "k1",
  recipeId: null,
  title: "tacos",
  icon: null,
  servings: 1,
  ...over,
});

function show(items: ScratchItem[]) {
  renderAt(
    <SlotCard
      slot="dinner"
      items={items}
      totals={{}}
      people={["Zach"]}
      swapList={[]}
      onSwap={vi.fn()}
      onPick={vi.fn()}
      onServings={vi.fn()}
      onRemove={vi.fn()}
      onAdd={vi.fn()}
    />,
  );
}

describe("SlotCard", () => {
  it("has no servings stepper on a typed meal", () => {
    show([item({ marker: "custom", freeText: "tacos" })]);
    expect(screen.queryByText("Servings")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "More servings of tacos" })).not.toBeInTheDocument();
    expect(screen.getByText("Unknown: not counted")).toBeInTheDocument();
  });

  it("has a servings stepper on a recipe", () => {
    show([item({ recipeId: "r1" })]);
    expect(screen.getByRole("button", { name: "More servings of tacos" })).toBeInTheDocument();
  });
});
