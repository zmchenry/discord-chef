import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Pencil, Tag, Trash2 } from "lucide-react";
import { describe, expect, it, vi } from "vitest";

import { OverflowMenu } from "./OverflowMenu";

describe("OverflowMenu", () => {
  it("opens, moves with arrows, selects, and gives focus back", async () => {
    const user = userEvent.setup();
    const edit = vi.fn();
    const del = vi.fn();
    render(
      <OverflowMenu
        items={[
          { label: "Edit", icon: Pencil, onSelect: edit },
          { label: "Sort A–Z", icon: Tag, onSelect: () => {}, checked: true },
          { label: "Delete", icon: Trash2, onSelect: del, destructive: true },
        ]}
      />,
    );
    const button = screen.getByRole("button", { name: "More actions" });
    expect(button).toHaveAttribute("aria-haspopup", "menu");

    await user.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("menuitem", { name: "Edit" })).toHaveFocus();
    expect(screen.getByRole("menuitemcheckbox", { name: /Sort A–Z/ })).toHaveAttribute("aria-checked", "true");

    await user.keyboard("{ArrowUp}");
    expect(screen.getByRole("menuitem", { name: "Delete" })).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(del).toHaveBeenCalledOnce();
    expect(screen.queryByRole("menu")).toBeNull();
    expect(button).toHaveFocus();

    await user.click(button);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).toBeNull();
    expect(button).toHaveFocus();
    expect(edit).not.toHaveBeenCalled();
  });
});

describe("ActionMenu on desktop", () => {
  const desktop = () =>
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: true,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));

  it("opens outside a clipping card, above the button when there's no room below", async () => {
    desktop();
    const user = userEvent.setup();
    render(
      <div data-testid="card" style={{ overflow: "hidden" }}>
        <OverflowMenu items={[{ label: "Edit", icon: Pencil, onSelect: () => {} }]} />
      </div>,
    );
    const button = screen.getByRole("button", { name: "More actions" });
    button.getBoundingClientRect = () => ({ top: 740, bottom: 765, left: 900, right: 944, width: 44, height: 25, x: 900, y: 740, toJSON: () => ({}) });

    await user.click(button);
    const menu = screen.getByRole("menu");
    expect(screen.getByTestId("card")).not.toContainElement(menu);
    const popover = menu.closest(".fixed") as HTMLElement;
    expect(popover.style.bottom).toBe(`${window.innerHeight - 740 + 4}px`);
    expect(popover.style.right).toBe(`${window.innerWidth - 944}px`);
    vi.unstubAllGlobals();
  });
});
