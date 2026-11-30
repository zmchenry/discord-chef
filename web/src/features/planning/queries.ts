import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { SlotKind, Meal } from "../../../../shared/schema";
import type { SlotRecipe, WeekSlot, WeekView } from "../../../../shared/planningApi";
import { planningApi } from "./api";
import type { RecipeForSlot } from "./typedMeal";

export const planningKeys = {
  week: (id: string) => ["week", id] as const,
  suggestions: (id: string, date: string, meal: Meal, q: string) => ["week", id, "suggestions", date, meal, q] as const,
  recommendations: (id: string) => ["week", id, "recommendations"] as const,
  themes: ["settings", "themes"] as const,
  calendar: ["settings", "calendar"] as const,
  household: ["settings", "household"] as const,
};

export const useWeek = (id: string) =>
  useQuery({ queryKey: planningKeys.week(id), queryFn: ({ signal }) => planningApi.week(id, signal) });

export const useSuggestions = (id: string, date: string, meal: Meal, q: string) =>
  useQuery({
    queryKey: planningKeys.suggestions(id, date, meal, q),
    queryFn: ({ signal }) => planningApi.suggestions(id, date, meal, q, signal),
    placeholderData: (prev) => prev,
  });

export const useRecommendations = (id: string) =>
  useQuery({ queryKey: planningKeys.recommendations(id), queryFn: ({ signal }) => planningApi.recommendations(id, signal) });

// One slot write: set (kind + recipe) or clear (set: null). `recipe` is only
// for the optimistic render.
export interface SlotChange {
  date: string;
  meal: Meal;
  set: {
    kind: SlotKind;
    recipeId: string | null;
    freeText?: string | null;
    linkUrl?: string | null;
    locked?: boolean;
    source?: "manual" | "suggested";
  } | null;
  recipe?: SlotRecipe | null;
}

// The write that puts this slot's meal somewhere (a copy, a lock toggle).
export const slotToSet = (slot: WeekSlot): NonNullable<SlotChange["set"]> => ({
  kind: slot.kind,
  recipeId: slot.recipeId,
  freeText: slot.freeText,
  linkUrl: slot.linkUrl,
});

function applyChange(week: WeekView, ch: SlotChange): WeekView {
  const others = week.slots.filter((s) => !(s.date === ch.date && s.meal === ch.meal));
  const prev = week.slots.find((s) => s.date === ch.date && s.meal === ch.meal);
  let slots = others;
  if (ch.set) {
    const unchanged = prev && prev.kind === ch.set.kind && prev.recipeId === ch.set.recipeId &&
      prev.freeText === (ch.set.freeText ?? null) &&
      prev.linkUrl === (ch.set.linkUrl ?? null);
    const next: WeekSlot = {
      date: ch.date,
      meal: ch.meal,
      kind: ch.set.kind,
      recipeId: ch.set.recipeId,
      freeText: ch.set.freeText ?? null,
      linkUrl: ch.set.linkUrl ?? null,
      recipe: ch.recipe ?? (unchanged ? prev.recipe : null),
      source: unchanged ? prev.source : (ch.set.source ?? "manual"),
      locked: ch.set.locked ?? prev?.locked ?? false,
    };
    slots = [...others, next];
  }
  return { ...week, slots, summary: { ...week.summary, filled: slots.length } };
}

// Writes go out one at a time per week (scope), each applied to the cache
// first and rolled back on failure. The server's week replaces the cache only
// when no other write is still in flight, so a late response never undoes a
// newer optimistic change.
export function useSlotMutation(weekId: string) {
  const qc = useQueryClient();
  const key = planningKeys.week(weekId);
  const mutationKey = ["slot", weekId];
  return useMutation({
    mutationKey,
    scope: { id: `slots-${weekId}` },
    mutationFn: async (changes: SlotChange[]) => {
      let last: WeekView | undefined;
      for (const ch of changes) {
        last = ch.set
          ? await planningApi.setSlot(weekId, ch.date, ch.meal, ch.set)
          : await planningApi.clearSlot(weekId, ch.date, ch.meal);
      }
      return last;
    },
    onMutate: async (changes) => {
      await qc.cancelQueries({ queryKey: key, exact: true });
      const before = qc.getQueryData<WeekView>(key);
      if (before) qc.setQueryData<WeekView>(key, changes.reduce(applyChange, before));
      return { before };
    },
    onError: (_err, _changes, ctx) => {
      if (ctx?.before) qc.setQueryData(key, ctx.before);
    },
    onSuccess: (week) => {
      if (week && qc.isMutating({ mutationKey }) === 1) qc.setQueryData(key, week);
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: planningKeys.recommendations(weekId) });
      void qc.invalidateQueries({ queryKey: ["week", weekId, "suggestions"] });
    },
  });
}

// Puts a recipe in the slot a typed meal came from, if that slot still holds
// the typed meal. Resolves to whether it did.
export function useFillSlot() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ forSlot, recipeId }: { forSlot: RecipeForSlot; recipeId: string }) => {
      const { weekId, date, meal } = forSlot;
      const week = await planningApi.week(weekId);
      const slot = week.slots.find((s) => s.date === date && s.meal === meal);
      if (slot?.kind !== "custom" || slot.freeText !== forSlot.freeText || slot.linkUrl !== forSlot.linkUrl) return false;
      await planningApi.setSlot(weekId, date, meal, { kind: "recipe", recipeId, locked: slot.locked });
      void qc.invalidateQueries({ queryKey: planningKeys.week(weekId) });
      return true;
    },
  });
}

export function useWeekAction(weekId: string, action: "autofill" | "finish") {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => planningApi[action](weekId),
    onSuccess: (week) => {
      qc.setQueryData(planningKeys.week(weekId), week);
      void qc.invalidateQueries({ queryKey: planningKeys.recommendations(weekId) });
    },
  });
}

export function useReplan(weekId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (keep: "mine" | "locked") => planningApi.replan(weekId, keep),
    onSuccess: (week) => {
      qc.setQueryData(planningKeys.week(weekId), week);
      void qc.invalidateQueries({ queryKey: planningKeys.recommendations(weekId) });
    },
  });
}
