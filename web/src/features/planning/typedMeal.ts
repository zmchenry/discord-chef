// Pure helpers for a typed meal: a planned meal with no recipe, which is a
// name, a link, or both.

import { z } from "zod";

import { mealSchema, type Meal } from "../../../../shared/schema";

export type TypedMeal = { freeText: string | null; linkUrl: string | null };

// What "Make this a recipe" hands the new-recipe form in router state: the
// slot to fill once the recipe is saved, and the typed meal it should still hold.
export interface RecipeForSlot {
  weekId: string;
  date: string;
  meal: Meal;
  freeText: string | null;
  linkUrl: string | null;
}

const forSlotStateSchema = z.object({
  forSlot: z.object({
    weekId: z.string(),
    date: z.string(),
    meal: mealSchema,
    freeText: z.string().nullable(),
    linkUrl: z.string().nullable(),
  }),
});

export function recipeForSlotFrom(state: unknown): RecipeForSlot | undefined {
  const parsed = forSlotStateSchema.safeParse(state);
  return parsed.success ? parsed.data.forSlot : undefined;
}

export const LINK_ERROR = "Enter a full link starting with https://";

export const NAME_ERROR = "Keep the name to 120 characters or fewer";

const HTTP = /^https?:\/\//i;

export function splitTyped(query: string): { name: string; link: string } {
  const text = query.trim();
  return HTTP.test(text) ? { name: "", link: text } : { name: text, link: "" };
}

// The suggestions endpoint takes at most 100 characters, and a link is not a
// recipe search.
export function suggestionQuery(query: string): string {
  return splitTyped(query).link ? "" : query.slice(0, 100);
}

function isLink(url: string): boolean {
  if (url.length > 2000 || !URL.canParse(url)) return false;
  const { protocol, hostname } = new URL(url);
  return (protocol === "http:" || protocol === "https:") && hostname !== "";
}

export function toTyped(
  name: string,
  link: string,
): { ok: true; value: TypedMeal } | { ok: false; error: string } {
  const freeText = name.trim();
  let linkUrl = link.trim();
  if (!freeText && !linkUrl) return { ok: false, error: "" };
  if (freeText.length > 120) return { ok: false, error: NAME_ERROR };
  if (linkUrl && !HTTP.test(linkUrl) && !/\s/.test(linkUrl) && linkUrl.includes(".") && !linkUrl.includes("://")) {
    linkUrl = `https://${linkUrl}`;
  }
  if (linkUrl && !isLink(linkUrl)) return { ok: false, error: LINK_ERROR };
  return { ok: true, value: { freeText: freeText || null, linkUrl: linkUrl || null } };
}
