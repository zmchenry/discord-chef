// Pure helpers for a typed meal: a planned meal with no recipe, which is a
// name, a link, or both.

export type TypedMeal = { freeText: string | null; linkUrl: string | null };

export const LINK_ERROR = "Enter a full link starting with https://";

export const NAME_ERROR = "Keep the name to 120 characters or fewer";

const HTTP = /^https?:\/\//i;

export function splitTyped(query: string): { name: string; link: string } {
  return HTTP.test(query) ? { name: "", link: query } : { name: query, link: "" };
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
  if (linkUrl && !HTTP.test(linkUrl)) return { ok: false, error: LINK_ERROR };
  return { ok: true, value: { freeText: freeText || null, linkUrl: linkUrl || null } };
}
