import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { WeekDay, WeekSlot } from "../../../../shared/planningApi";
import { DayCard } from "./DayCard";

const day = (events: WeekDay["events"]): WeekDay => ({
  date: "2026-12-01",
  weekday: 2,
  theme: { weekday: 2, label: "Taco Tuesday", tags: [], meals: ["dinner"] },
  constraints: [{ kind: "max_minutes", minutes: 25, meals: ["dinner"], reason: "Soccer 5:30–7 → 25 min or less" }],
  events,
});

const dinner: WeekSlot = {
  date: "2026-12-01",
  meal: "dinner",
  kind: "recipe",
  recipeId: "r",
  recipe: { id: "r", title: "Fish Tacos", icon: null, totalMinutes: null },
  freeText: null,
  linkUrl: null,
  source: "manual",
  locked: false,
};

describe("DayCard", () => {
  it("shows the day's calendar on one line under the dinner, without the constraint chips", () => {
    render(<DayCard day={day([{ title: "Soccer", time: "5:30–7", allDay: false }])} slots={[dinner]} onOpen={vi.fn()} />);
    const line = screen.getByText("Soccer 5:30–7");
    expect(line).toHaveClass("truncate");
    expect(screen.getByRole("button", { name: "Dinner: Fish Tacos" }).compareDocumentPosition(line)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(screen.queryByText(/25 min or less/)).not.toBeInTheDocument();
  });

  it("has no calendar line on a day with nothing on the calendar", () => {
    const { container } = render(<DayCard day={day([])} slots={[dinner]} onOpen={vi.fn()} />);
    expect(container.querySelector("p.truncate")).toBeNull();
  });
});
