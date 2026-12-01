import { describe, expect, it } from "vitest";

import { eventLine, slotTitle } from "./format";

const slot = (s: Partial<Parameters<typeof slotTitle>[0]>) => ({
  kind: "custom" as const,
  recipe: null,
  freeText: null,
  linkUrl: null,
  ...s,
});

describe("slotTitle", () => {
  it("is the typed name for a typed slot with text", () => {
    expect(slotTitle(slot({ freeText: "tacos", linkUrl: "https://www.instagram.com/reel/abc/" }))).toBe("tacos");
  });

  it("is the link's host for a typed slot with only a link", () => {
    expect(slotTitle(slot({ linkUrl: "https://www.instagram.com/reel/abc/" }))).toBe("instagram.com");
  });

  it("is the recipe's title for a recipe slot", () => {
    expect(
      slotTitle(slot({ kind: "recipe", recipe: { id: "r1", title: "Fish Tacos", icon: null, totalMinutes: 20 } })),
    ).toBe("Fish Tacos");
  });

  it("is the marker label for eat_out", () => {
    expect(slotTitle(slot({ kind: "eat_out" }))).toBe("Eat out");
  });
});

describe("eventLine", () => {
  it("puts the title before the time, and an all-day event by name", () => {
    expect(
      eventLine([
        { title: "Soccer", time: "5:30–7", allDay: false },
        { title: "Trip", time: "All day", allDay: true },
      ]),
    ).toBe("Soccer 5:30–7 · Trip");
  });
});
