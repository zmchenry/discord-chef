import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { WeekDay, WeekSlot } from "../../../../shared/planningApi";
import { renderAt } from "../../test/render";
import { DayStep } from "./DayStep";

const weekId = "2026-11-29";
const day: WeekDay = { date: "2026-12-01", weekday: 2, theme: null, constraints: [], events: [] };
const link = "https://www.instagram.com/reel/Cx123/";
const typed: WeekSlot = {
  date: day.date,
  meal: "dinner",
  kind: "custom",
  recipeId: null,
  recipe: null,
  freeText: "tacos",
  linkUrl: link,
  source: "manual",
  locked: true,
};

beforeEach(() => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json({ suggestions: [] })),
  );
});

function show(slot: WeekSlot | undefined) {
  const onPick = vi.fn();
  renderAt(<DayStep weekId={weekId} day={day} slot={slot} error={null} onPick={onPick} />);
  return onPick;
}

const settled = () => screen.findByText(/^No (ideas|dinners match)$/);

describe("DayStep", () => {
  it("adds a typed dinner unlocked", async () => {
    const onPick = show(undefined);
    await settled();
    await userEvent.type(screen.getByRole("searchbox"), "tacos");
    await settled();
    await userEvent.click(screen.getByRole("button", { name: "Add “tacos” without a recipe" }));
    expect(onPick).toHaveBeenCalledWith({ kind: "custom", recipeId: null, freeText: "tacos", linkUrl: null, locked: false });
  });

  it("editing a locked typed dinner keeps it locked", async () => {
    const onPick = show(typed);
    await settled();
    await userEvent.click(screen.getByRole("button", { name: "Edit" }));
    const card = screen.getByRole("form", { name: "Without a recipe" });
    const name = within(card).getByLabelText("Name");
    await userEvent.clear(name);
    await userEvent.type(name, "fish tacos");
    await userEvent.click(within(card).getByRole("button", { name: "Save" }));
    expect(onPick).toHaveBeenCalledWith({
      kind: "custom",
      recipeId: null,
      freeText: "fish tacos",
      linkUrl: link,
      locked: true,
    });
  });
});
