import { describe, expect, it } from "vitest";

import { recipeForSlotFrom, splitTyped, suggestionQuery, toTyped } from "./typedMeal";

const LINK_ERROR = "Enter a full link starting with https://";

describe("splitTyped", () => {
  it("treats plain text as a name", () => {
    expect(splitTyped("tacos")).toEqual({ name: "tacos", link: "" });
  });

  it("treats a scheme-less address as a name", () => {
    expect(splitTyped("instagram.com/reel/abc")).toEqual({ name: "instagram.com/reel/abc", link: "" });
  });

  it("treats an http(s) address as a link", () => {
    expect(splitTyped("https://www.instagram.com/reel/abc/")).toEqual({
      name: "",
      link: "https://www.instagram.com/reel/abc/",
    });
    expect(splitTyped("http://a.example/r")).toEqual({ name: "", link: "http://a.example/r" });
  });

  it("trims a link pasted with spaces around it", () => {
    expect(splitTyped("  https://a.example/r ")).toEqual({ name: "", link: "https://a.example/r" });
  });

  it("trims a name", () => {
    expect(splitTyped("  tacos ")).toEqual({ name: "tacos", link: "" });
  });
});

describe("suggestionQuery", () => {
  it("does not search for a link", () => {
    expect(suggestionQuery("https://a.example/" + "x".repeat(110))).toBe("");
  });

  it("cuts a long name to 100 characters", () => {
    const name = "abcdefghij".repeat(13);
    expect(suggestionQuery(name)).toBe(name.slice(0, 100));
  });

  it("keeps a short name", () => {
    expect(suggestionQuery("tacos")).toBe("tacos");
  });
});

describe("toTyped", () => {
  it("trims the name and leaves the link null", () => {
    expect(toTyped(" tacos ", "")).toEqual({ ok: true, value: { freeText: "tacos", linkUrl: null } });
  });

  it("adds https:// to a link typed without a scheme", () => {
    expect(toTyped("", "instagram.com/reel/abc")).toEqual({
      ok: true,
      value: { freeText: null, linkUrl: "https://instagram.com/reel/abc" },
    });
  });

  it("keeps both fields", () => {
    expect(toTyped("Tacos", " https://a.example/r ")).toEqual({
      ok: true,
      value: { freeText: "Tacos", linkUrl: "https://a.example/r" },
    });
  });

  it("rejects text that is not a link", () => {
    expect(toTyped("tacos", "not a link")).toEqual({ ok: false, error: LINK_ERROR });
  });

  it("rejects a non-http scheme", () => {
    expect(toTyped("", "ftp://a.example/r")).toEqual({ ok: false, error: LINK_ERROR });
  });

  it("rejects a link with no host", () => {
    expect(toTyped("", "https://")).toEqual({ ok: false, error: LINK_ERROR });
  });

  it("rejects a link with a space in it", () => {
    expect(toTyped("", "https://foo bar")).toEqual({ ok: false, error: LINK_ERROR });
  });

  it("rejects a link over 2000 characters", () => {
    expect(toTyped("", "https://a.example/" + "x".repeat(2000))).toEqual({ ok: false, error: LINK_ERROR });
  });

  it("accepts a full link", () => {
    expect(toTyped("", "https://a.example/r")).toEqual({
      ok: true,
      value: { freeText: null, linkUrl: "https://a.example/r" },
    });
  });

  it("rejects both fields empty without an error message", () => {
    expect(toTyped("  ", "")).toEqual({ ok: false, error: "" });
  });

  it("rejects a name over 120 characters", () => {
    expect(toTyped("x".repeat(121), "")).toEqual({ ok: false, error: "Keep the name to 120 characters or fewer" });
    expect(toTyped("x".repeat(120), "").ok).toBe(true);
  });
});

describe("recipeForSlotFrom", () => {
  const forSlot = { weekId: "2026-11-22", date: "2026-11-24", meal: "dinner", freeText: "tacos", linkUrl: null };

  it("reads forSlot from router state", () => {
    expect(recipeForSlotFrom({ forSlot })).toEqual(forSlot);
  });

  it("ignores state without a whole forSlot", () => {
    expect(recipeForSlotFrom(null)).toBeUndefined();
    expect(recipeForSlotFrom({ imported: {} })).toBeUndefined();
    expect(recipeForSlotFrom({ forSlot: { ...forSlot, meal: "brunch" } })).toBeUndefined();
  });
});
