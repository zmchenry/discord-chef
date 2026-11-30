import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { addDays, type WeekDay, type WeekSlot } from "../../../../shared/planningApi";
import { renderAt } from "../../test/render";
import { SlotSheet } from "./SlotSheet";

const weekId = "2026-11-29";
const days: WeekDay[] = Array.from({ length: 7 }, (_, i) => ({
  date: addDays(weekId, i),
  weekday: i,
  theme: null,
  constraints: [],
  events: [],
}));
const day = days[2]!;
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
  locked: false,
};

// No suggestions; everything else the sheet asks for (the week's nutrition)
// is a 404, which the servings section treats as nothing to show.
beforeEach(() => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL) =>
      String(input).includes("/suggestions")
        ? Response.json({ suggestions: [] })
        : Response.json({ error: "not found" }, { status: 404 }),
    ),
  );
});

function open(slot: WeekSlot | undefined) {
  const onApply = vi.fn();
  const onClose = vi.fn();
  renderAt(
    <SlotSheet weekId={weekId} day={day} days={days} meal="dinner" slot={slot} onApply={onApply} onClose={onClose} />,
  );
  return { onApply, onClose };
}

const settled = () => screen.findByText(/^No (suggestions|recipes match)$/);
const card = () => screen.getByRole("form", { name: "Without a recipe" });

describe("SlotSheet", () => {
  it("adds a typed meal", async () => {
    const { onApply, onClose } = open(undefined);
    await settled();
    const search = screen.getByPlaceholderText("Search recipes, or type a meal");
    expect(screen.queryByRole("form", { name: "Without a recipe" })).not.toBeInTheDocument();
    await userEvent.type(search, "tacos");
    await settled();
    await userEvent.click(screen.getByRole("button", { name: "Add “tacos” without a recipe" }));
    expect(onApply).toHaveBeenCalledWith([
      { date: day.date, meal: "dinner", set: { kind: "custom", recipeId: null, freeText: "tacos", linkUrl: null } },
    ]);
    expect(onClose).toHaveBeenCalled();
  });

  it("does not search recipes for a pasted link", async () => {
    open(undefined);
    await settled();
    const pasted = "https://www.example.com/recipes/" + "x".repeat(95);
    expect(pasted).toHaveLength(127);
    await userEvent.click(screen.getByPlaceholderText("Search recipes, or type a meal"));
    await userEvent.paste(pasted);
    expect(await screen.findByRole("button", { name: "Add this link without a recipe" })).toBeInTheDocument();
    await settled();
    const asked = vi.mocked(fetch).mock.calls.map(([input]) => new URL(String(input), "http://x").searchParams.get("q"));
    expect(asked).not.toContain(pasted);
  });

  it("copies a typed meal with its name and link", async () => {
    const { onApply } = open(typed);
    await settled();
    await userEvent.click(screen.getByRole("button", { name: "More actions" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "Copy to other days…" }));
    await userEvent.click(screen.getByRole("button", { name: "Thu" }));
    await userEvent.click(screen.getByRole("button", { name: "Copy to 1 day" }));
    expect(onApply).toHaveBeenCalledWith([
      {
        date: days[4]!.date,
        meal: "dinner",
        set: { kind: "custom", recipeId: null, freeText: "tacos", linkUrl: link },
        recipe: null,
      },
    ]);
  });

  it("a typed slot does not say Now", async () => {
    open(typed);
    await settled();
    expect(screen.queryByText(/Now:/)).not.toBeInTheDocument();
  });

  it("a recipe slot says Now", async () => {
    open({ ...typed, kind: "leftovers", freeText: null, linkUrl: null });
    await settled();
    expect(screen.getByText(/Now:/)).toBeInTheDocument();
  });

  it("opens a typed slot on its name", async () => {
    open(typed);
    await settled();
    expect(screen.getByRole("searchbox")).toHaveValue("tacos");
    expect(screen.getByText("instagram.com/reel/Cx123/")).toBeInTheDocument();
    const openLink = screen.getByRole("link", { name: "Open link" });
    expect(openLink).toHaveAttribute("href", link);
    expect(openLink).toHaveAttribute("target", "_blank");
    expect(openLink).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("has no Open link for a typed slot without a link", async () => {
    open({ ...typed, linkUrl: null });
    await settled();
    expect(screen.queryByRole("link", { name: "Open link" })).not.toBeInTheDocument();
  });

  it("a typed slot shows the card only after Edit", async () => {
    open(typed);
    await settled();
    expect(screen.queryByRole("form", { name: "Without a recipe" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Edit" }));
    expect(within(card()).getByLabelText("Name")).toHaveValue("tacos");
    expect(within(card()).getByLabelText("Link")).toHaveValue(link);
    expect(within(card()).getByRole("button", { name: "Save" })).toBeInTheDocument();
  });

  it("makes a typed slot into a recipe", async () => {
    renderAt(
      <SlotSheet weekId={weekId} day={day} days={days} meal="dinner" slot={typed} onApply={vi.fn()} onClose={vi.fn()} />,
      { path: "/week", route: "/week" },
    );
    await settled();
    await userEvent.click(screen.getByRole("button", { name: "Make this a recipe" }));
    expect(await screen.findByText("other page")).toBeInTheDocument();
  });

  it("offers no Make this a recipe when makeRecipe is false", async () => {
    renderAt(
      <SlotSheet
        weekId={weekId}
        day={day}
        days={days}
        meal="dinner"
        slot={typed}
        makeRecipe={false}
        onApply={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    await settled();
    expect(screen.getByRole("button", { name: "Edit" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Make this a recipe" })).not.toBeInTheDocument();
  });

  it("offers Make this a recipe by default", async () => {
    open(typed);
    await settled();
    expect(screen.getByRole("button", { name: "Make this a recipe" })).toBeInTheDocument();
  });

  it("saving an edit keeps the link", async () => {
    const { onApply } = open(typed);
    await settled();
    await userEvent.click(screen.getByRole("button", { name: "Edit" }));
    const name = within(card()).getByLabelText("Name");
    await userEvent.clear(name);
    await userEvent.type(name, "fish tacos");
    await userEvent.click(within(card()).getByRole("button", { name: "Save" }));
    expect(onApply).toHaveBeenCalledWith([
      {
        date: day.date,
        meal: "dinner",
        set: { kind: "custom", recipeId: null, freeText: "fish tacos", linkUrl: link },
      },
    ]);
  });
});
