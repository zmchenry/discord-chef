import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { renderAt } from "../../test/render";
import { WithoutRecipeCard } from "./WithoutRecipeCard";

function WithSearch() {
  const [query, setQuery] = useState("");
  return (
    <>
      <input aria-label="Search" value={query} onChange={(e) => setQuery(e.target.value)} />
      <WithoutRecipeCard query={query} initial={undefined} onAdd={vi.fn()} />
    </>
  );
}

const expand = (name = "With a link") => userEvent.click(screen.getByRole("button", { name }));
const init = { freeText: "Tacos", linkUrl: null };

describe("WithoutRecipeCard", () => {
  it("starts as one row", () => {
    renderAt(<WithoutRecipeCard query="tacos" initial={undefined} onAdd={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Add “tacos” without a recipe" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "With a link" })).toBeInTheDocument();
    expect(screen.queryByLabelText("Name")).not.toBeInTheDocument();
  });

  it("one tap adds a name", async () => {
    const onAdd = vi.fn();
    renderAt(<WithoutRecipeCard query="tacos" initial={undefined} onAdd={onAdd} />);
    await userEvent.click(screen.getByRole("button", { name: "Add “tacos” without a recipe" }));
    expect(onAdd).toHaveBeenCalledWith({ freeText: "tacos", linkUrl: null });
  });

  it("one tap adds a pasted link", async () => {
    const onAdd = vi.fn();
    const url = "https://www.instagram.com/reel/abc/";
    renderAt(<WithoutRecipeCard query={url} initial={undefined} onAdd={onAdd} />);
    expect(screen.getByRole("button", { name: "With a name" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Add this link without a recipe" }));
    expect(onAdd).toHaveBeenCalledWith({ freeText: null, linkUrl: url });
  });

  it("With a link opens the form on the Link field", async () => {
    renderAt(<WithoutRecipeCard query="tacos" initial={undefined} onAdd={vi.fn()} />);
    await expand();
    expect(screen.getByLabelText("Name")).toHaveValue("tacos");
    expect(screen.getByLabelText("Link")).toHaveFocus();
  });

  it("With a name opens the form on the Name field", async () => {
    renderAt(<WithoutRecipeCard query="https://a.example/r" initial={undefined} onAdd={vi.fn()} />);
    await expand("With a name");
    expect(screen.getByLabelText("Name")).toHaveFocus();
  });

  it("a name that is too long opens the form with the error", async () => {
    const onAdd = vi.fn();
    renderAt(<WithoutRecipeCard query={"x".repeat(121)} initial={undefined} onAdd={onAdd} />);
    await userEvent.click(screen.getByRole("button", { name: /^Add “x+” without a recipe$/ }));
    expect(onAdd).not.toHaveBeenCalled();
    expect(screen.getByText("Keep the name to 120 characters or fewer")).toBeInTheDocument();
    expect(screen.getByLabelText("Name")).toBeVisible();
  });

  it("editing starts open", () => {
    renderAt(<WithoutRecipeCard query="" initial={init} onAdd={vi.fn()} />);
    expect(screen.getByLabelText("Name")).toBeVisible();
    expect(screen.queryByRole("button", { name: "With a link" })).not.toBeInTheDocument();
  });

  it("fills Name from a typed query and enables Add", async () => {
    renderAt(<WithoutRecipeCard query="tacos" initial={undefined} onAdd={vi.fn()} />);
    await expand();
    expect(screen.getByRole("heading", { name: "Without a recipe" })).toBeInTheDocument();
    expect(screen.getByLabelText("Name")).toHaveValue("tacos");
    expect(screen.getByLabelText("Link")).toHaveValue("");
    expect(screen.getByRole("button", { name: "Add" })).toBeEnabled();
  });

  it("fills Link from a pasted link and leaves Name empty", async () => {
    renderAt(<WithoutRecipeCard query="https://www.instagram.com/reel/abc/" initial={undefined} onAdd={vi.fn()} />);
    await expand("With a name");
    expect(screen.getByLabelText("Link")).toHaveValue("https://www.instagram.com/reel/abc/");
    expect(screen.getByLabelText("Name")).toHaveValue("");
  });

  it("disables Add with nothing typed", async () => {
    renderAt(<WithoutRecipeCard query="" initial={undefined} onAdd={vi.fn()} />);
    await expand();
    expect(screen.getByRole("button", { name: "Add" })).toBeDisabled();
  });

  it("limits Name to 120 characters", async () => {
    renderAt(<WithoutRecipeCard query="" initial={undefined} onAdd={vi.fn()} />);
    await expand();
    expect(screen.getByLabelText("Name")).toHaveAttribute("maxlength", "120");
  });

  it("calls onAdd with the typed meal", async () => {
    const onAdd = vi.fn();
    renderAt(<WithoutRecipeCard query="tacos" initial={undefined} onAdd={onAdd} />);
    await expand();
    await userEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(onAdd).toHaveBeenCalledWith({ freeText: "tacos", linkUrl: null });
  });

  it("shows the error for a bad link and does not call onAdd", async () => {
    const onAdd = vi.fn();
    renderAt(<WithoutRecipeCard query="tacos" initial={undefined} onAdd={onAdd} />);
    await expand();
    await userEvent.type(screen.getByLabelText("Link"), "not a link");
    await userEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(screen.getByText("Enter a full link starting with https://")).toBeInTheDocument();
    expect(onAdd).not.toHaveBeenCalled();
  });

  it("starts from initial", () => {
    renderAt(
      <WithoutRecipeCard query="" initial={{ freeText: "Tacos", linkUrl: "https://a.example/r" }} onAdd={vi.fn()} />,
    );
    expect(screen.getByLabelText("Name")).toHaveValue("Tacos");
    expect(screen.getByLabelText("Link")).toHaveValue("https://a.example/r");
  });

  it("pressing Enter in Name adds the meal", async () => {
    const onAdd = vi.fn();
    renderAt(<WithoutRecipeCard query="" initial={undefined} onAdd={onAdd} />);
    await expand();
    await userEvent.type(screen.getByLabelText("Name"), "tacos{Enter}");
    expect(onAdd).toHaveBeenCalledWith({ freeText: "tacos", linkUrl: null });
  });

  it("a link without a scheme is saved with https", async () => {
    const onAdd = vi.fn();
    renderAt(<WithoutRecipeCard query="" initial={undefined} onAdd={onAdd} />);
    await expand();
    const link = screen.getByLabelText("Link");
    expect(link).toHaveAttribute("type", "text");
    await userEvent.type(link, "instagram.com/reel/abc");
    await userEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(onAdd).toHaveBeenCalledWith({ freeText: null, linkUrl: "https://instagram.com/reel/abc" });
  });

  it("Enter with both fields empty does nothing", async () => {
    const onAdd = vi.fn();
    renderAt(<WithoutRecipeCard query="" initial={undefined} onAdd={onAdd} />);
    await expand();
    await userEvent.type(screen.getByLabelText("Name"), "{Enter}");
    expect(onAdd).not.toHaveBeenCalled();
    expect(screen.queryByText("Enter a full link starting with https://")).not.toBeInTheDocument();
  });

  it("with initial, the fields ignore the query", async () => {
    const onAdd = vi.fn();
    const link = "https://www.instagram.com/reel/abc/";
    renderAt(<WithoutRecipeCard query="tacos" initial={{ freeText: "tacos", linkUrl: link }} onAdd={onAdd} />);
    expect(screen.getByLabelText("Link")).toHaveValue(link);
    expect(screen.getByLabelText("Name")).toHaveValue("tacos");
    await userEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(onAdd).toHaveBeenCalledWith({ freeText: "tacos", linkUrl: link });
  });

  it("follows query until the person types in that field", async () => {
    renderAt(<WithSearch />);
    await userEvent.type(screen.getByLabelText("Search"), "tacos");
    await expand();
    expect(screen.getByLabelText("Name")).toHaveValue("tacos");
    await userEvent.type(screen.getByLabelText("Name"), "!");
    await userEvent.type(screen.getByLabelText("Search"), " al pastor");
    expect(screen.getByLabelText("Name")).toHaveValue("tacos!");
  });

  it("the one-tap button always shows \"no recipe\"", () => {
    const { unmount } = renderAt(<WithoutRecipeCard query="pizza night" initial={undefined} onAdd={vi.fn()} />);
    const named = within(screen.getByRole("button", { name: "Add “pizza night” without a recipe" }));
    expect(named.getByText("pizza night")).toBeInTheDocument();
    expect(named.getByText("no recipe")).toBeInTheDocument();
    expect(named.queryByText(/without a recipe/)).not.toBeInTheDocument();
    unmount();

    renderAt(<WithoutRecipeCard query="https://www.instagram.com/reel/abc/" initial={undefined} onAdd={vi.fn()} />);
    const link = within(screen.getByRole("button", { name: "Add this link without a recipe" }));
    expect(link.getByText("Add this link")).toBeInTheDocument();
    expect(link.getByText("no recipe")).toBeInTheDocument();
  });
});
