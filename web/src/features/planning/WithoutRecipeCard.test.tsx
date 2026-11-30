import { screen } from "@testing-library/react";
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

describe("WithoutRecipeCard", () => {
  it("fills Name from a typed query and enables Add", () => {
    renderAt(<WithoutRecipeCard query="tacos" initial={undefined} onAdd={vi.fn()} />);
    expect(screen.getByRole("heading", { name: "Without a recipe" })).toBeInTheDocument();
    expect(screen.getByLabelText("Name")).toHaveValue("tacos");
    expect(screen.getByLabelText("Link")).toHaveValue("");
    expect(screen.getByRole("button", { name: "Add" })).toBeEnabled();
  });

  it("fills Link from a pasted link and leaves Name empty", () => {
    renderAt(<WithoutRecipeCard query="https://www.instagram.com/reel/abc/" initial={undefined} onAdd={vi.fn()} />);
    expect(screen.getByLabelText("Link")).toHaveValue("https://www.instagram.com/reel/abc/");
    expect(screen.getByLabelText("Name")).toHaveValue("");
  });

  it("disables Add with nothing typed", () => {
    renderAt(<WithoutRecipeCard query="" initial={undefined} onAdd={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Add" })).toBeDisabled();
  });

  it("limits Name to 120 characters", () => {
    renderAt(<WithoutRecipeCard query="" initial={undefined} onAdd={vi.fn()} />);
    expect(screen.getByLabelText("Name")).toHaveAttribute("maxlength", "120");
  });

  it("calls onAdd with the typed meal", async () => {
    const onAdd = vi.fn();
    renderAt(<WithoutRecipeCard query="tacos" initial={undefined} onAdd={onAdd} />);
    await userEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(onAdd).toHaveBeenCalledWith({ freeText: "tacos", linkUrl: null });
  });

  it("shows the error for a bad link and does not call onAdd", async () => {
    const onAdd = vi.fn();
    renderAt(<WithoutRecipeCard query="tacos" initial={undefined} onAdd={onAdd} />);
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
    await userEvent.type(screen.getByLabelText("Name"), "tacos{Enter}");
    expect(onAdd).toHaveBeenCalledWith({ freeText: "tacos", linkUrl: null });
  });

  it("a link without a scheme is saved with https", async () => {
    const onAdd = vi.fn();
    renderAt(<WithoutRecipeCard query="" initial={undefined} onAdd={onAdd} />);
    const link = screen.getByLabelText("Link");
    expect(link).toHaveAttribute("type", "text");
    await userEvent.type(link, "instagram.com/reel/abc");
    await userEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(onAdd).toHaveBeenCalledWith({ freeText: null, linkUrl: "https://instagram.com/reel/abc" });
  });

  it("Enter with both fields empty does nothing", async () => {
    const onAdd = vi.fn();
    renderAt(<WithoutRecipeCard query="" initial={undefined} onAdd={onAdd} />);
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
    expect(screen.getByLabelText("Name")).toHaveValue("tacos");
    await userEvent.type(screen.getByLabelText("Name"), "!");
    await userEvent.type(screen.getByLabelText("Search"), " al pastor");
    expect(screen.getByLabelText("Name")).toHaveValue("tacos!");
  });
});
