import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { WeekSlot, WeekView } from "../../../shared/planningApi";
import type { Recipe } from "../../../shared/schema";
import type { RecipeForSlot } from "../features/planning/typedMeal";
import { renderAt } from "../test/render";
import { RecipeForm } from "./RecipeEditPage";

afterEach(() => vi.unstubAllGlobals());

const saved: Recipe = {
  id: "7f1c1f43-7a35-4a5e-8d3e-1f2b3c4d5e6f",
  title: "Pancakes",
  description: null,
  sourceUrl: null,
  imageUrl: null,
  icon: null,
  servings: 2,
  prepMinutes: null,
  cookMinutes: null,
  instructions: ["Mix", "Fry"],
  notes: null,
  tags: ["breakfast"],
  ingredients: [],
  createdBy: "dev@example.com",
  createdAt: 1,
  updatedAt: 1,
  archivedAt: null,
  notionPageId: null,
};

describe("RecipeForm", () => {
  it("labels every field", () => {
    renderAt(<RecipeForm />);
    for (const label of ["Title", "Tags", "Servings", "Prep min", "Cook min", "Ingredients", "Steps", "Source link"]) {
      expect(screen.getByLabelText(label)).toBeInTheDocument();
    }
  });

  it("validates before sending anything", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    renderAt(<RecipeForm />);
    await userEvent.type(screen.getByLabelText("Servings"), "lots");
    await userEvent.click(screen.getByRole("button", { name: "Save recipe" }));
    expect(screen.getByText("Give the recipe a title.")).toBeInTheDocument();
    expect(screen.getByLabelText("Servings")).toHaveAttribute("aria-invalid", "true");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("POSTs the parsed recipe and navigates to it", async () => {
    const fetch = vi.fn(async (_url: string, _init?: RequestInit) => Response.json(saved, { status: 201 }));
    vi.stubGlobal("fetch", fetch);
    renderAt(<RecipeForm />, { path: "/recipes/new", route: "/recipes/new" });

    await userEvent.type(screen.getByLabelText("Title"), "Pancakes");
    await userEvent.type(screen.getByLabelText("Tags"), "Breakfast, weekend");
    await userEvent.type(screen.getByLabelText("Servings"), "2");
    await userEvent.type(screen.getByLabelText("Ingredients"), "flour{enter}{enter}milk");
    await userEvent.type(screen.getByLabelText("Steps"), "Mix{enter}Fry");
    await userEvent.click(screen.getByRole("button", { name: "Save recipe" }));

    await waitFor(() => expect(fetch).toHaveBeenCalledOnce());
    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe("/api/recipes");
    expect(init?.method).toBe("POST");
    expect(JSON.parse(init?.body as string)).toMatchObject({
      title: "Pancakes",
      tags: ["breakfast", "weekend"],
      servings: 2,
      ingredients: [{ rawText: "flour" }, { rawText: "milk" }],
      instructions: ["Mix", "Fry"],
      sourceUrl: null,
    });
    expect(await screen.findByText("other page")).toBeInTheDocument();
  });
});

describe("RecipeForm for a typed meal", () => {
  const link = "https://www.instagram.com/reel/abc/";
  const forSlot: RecipeForSlot = { weekId: "2026-11-22", date: "2026-11-24", meal: "dinner", freeText: "tacos", linkUrl: link };
  const existingId = "0b5a2c9e-1d4f-4e8a-9c3b-2a1f0e9d8c7b";

  const typedSlot: WeekSlot = {
    date: "2026-11-24",
    meal: "dinner",
    kind: "custom",
    recipeId: null,
    recipe: null,
    freeText: "tacos",
    linkUrl: link,
    source: "manual",
    locked: false,
  };

  const week = (slot: WeekSlot): WeekView => ({
    id: "2026-11-22",
    status: "draft",
    changedSinceFinish: false,
    days: [],
    slots: [slot],
    summary: { filled: 1, total: 21, estCostCents: null, shared: [] },
    calendar: "none",
    calendarFetchedAt: null,
    clashes: [],
  });

  // Answers the recipe POST with `post`, the week GET with `slot`, and a slot PUT with that week.
  function stubApi(post: () => Response, slot: WeekSlot) {
    const fetch = vi.fn(async (url: string, init?: RequestInit) => {
      if (url === "/api/recipes" && init?.method === "POST") return post();
      return Response.json(week(slot));
    });
    vi.stubGlobal("fetch", fetch);
    return fetch;
  }

  const puts = (fetch: ReturnType<typeof stubApi>) => fetch.mock.calls.filter(([, init]) => init?.method === "PUT");

  function Where() {
    const { pathname, search } = useLocation();
    return <p>at {`${pathname}${search}`}</p>;
  }

  function renderForSlot() {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
    return render(
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={["/recipes/new"]}>
          <Routes>
            <Route path="/recipes/new" element={<RecipeForm forSlot={forSlot} />} />
            <Route path="*" element={<Where />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );
  }

  it("starts from the typed meal", () => {
    renderForSlot();
    expect(screen.getByLabelText("Title")).toHaveValue("tacos");
    expect(screen.getByLabelText("Source link")).toHaveValue(link);
  });

  it("fills the slot after saving", async () => {
    const fetch = stubApi(() => Response.json(saved, { status: 201 }), typedSlot);
    renderForSlot();
    await userEvent.click(screen.getByRole("button", { name: "Save recipe" }));

    expect(await screen.findByText("at /week?week=2026-11-22")).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith("/api/weeks/2026-11-22", expect.anything());
    const [put] = puts(fetch);
    expect(put?.[0]).toBe("/api/weeks/2026-11-22/slots/2026-11-24/dinner");
    expect(JSON.parse(put?.[1]?.body as string)).toEqual({ kind: "recipe", recipeId: saved.id, locked: false });
  });

  it("leaves a changed slot alone", async () => {
    const changed: WeekSlot = {
      ...typedSlot,
      kind: "recipe",
      recipeId: existingId,
      recipe: { id: existingId, title: "Chili", icon: null, totalMinutes: null },
      freeText: null,
      linkUrl: null,
    };
    const fetch = stubApi(() => Response.json(saved, { status: 201 }), changed);
    renderForSlot();
    await userEvent.click(screen.getByRole("button", { name: "Save recipe" }));

    expect(await screen.findByText(`at /recipes/${saved.id}`)).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith("/api/weeks/2026-11-22", expect.anything());
    expect(puts(fetch)).toEqual([]);
  });

  it("offers the existing recipe on a title clash", async () => {
    const fetch = stubApi(
      () => Response.json({ error: "A recipe with this title already exists", existingId }, { status: 409 }),
      typedSlot,
    );
    renderForSlot();
    await userEvent.click(screen.getByRole("button", { name: "Save recipe" }));
    await userEvent.click(await screen.findByRole("button", { name: "Use it for Tue dinner" }));

    expect(await screen.findByText("at /week?week=2026-11-22")).toBeInTheDocument();
    const [put] = puts(fetch);
    expect(put?.[0]).toBe("/api/weeks/2026-11-22/slots/2026-11-24/dinner");
    expect(JSON.parse(put?.[1]?.body as string)).toEqual({ kind: "recipe", recipeId: existingId, locked: false });
  });

  it("goes to the recipe when filling the slot fails", async () => {
    const fetch = vi.fn(async (url: string, init?: RequestInit) =>
      url === "/api/recipes" && init?.method === "POST"
        ? Response.json(saved, { status: 201 })
        : Response.json({ error: "boom" }, { status: 500 }),
    );
    vi.stubGlobal("fetch", fetch);
    renderForSlot();
    await userEvent.click(screen.getByRole("button", { name: "Save recipe" }));

    expect(await screen.findByText(`at /recipes/${saved.id}`)).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("cancels back to the week", () => {
    renderForSlot();
    const cancels = screen.getAllByRole("link", { name: "Cancel" });
    expect(cancels).toHaveLength(2);
    for (const cancel of cancels) expect(cancel).toHaveAttribute("href", "/week?week=2026-11-22");
  });
});
