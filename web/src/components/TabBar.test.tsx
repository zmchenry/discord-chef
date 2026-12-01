import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { renderAt } from "../test/render";
import { TabBar } from "./TabBar";

describe("TabBar", () => {
  it("marks the current route's tab, including nested routes", () => {
    renderAt(<TabBar />, { path: "/recipes/abc" });
    expect(screen.getByRole("link", { name: "Recipes" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Week" })).not.toHaveAttribute("aria-current");
  });

  it("has Today first and no More tab", () => {
    renderAt(<TabBar />, { path: "/today" });
    expect(screen.getAllByRole("link").map((l) => l.textContent)).toEqual(["Today", "Week", "Recipes", "Shop"]);
    expect(screen.getByRole("link", { name: "Today" })).toHaveAttribute("aria-current", "page");
  });
});
