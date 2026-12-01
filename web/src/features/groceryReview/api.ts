import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  groceryReviewSchema,
  type GroceryChoicesInput,
  type GroceryReview,
} from "../../../../shared/groceryReview";
import type { WeekView } from "../../../../shared/planningApi";
import { request } from "../planning/api";
import { shoppingKey } from "../shopping/queries";

export const groceryApi = {
  review: (weekId: string, signal?: AbortSignal) => request(groceryReviewSchema, `/weeks/${weekId}/groceries`, { signal }),
  choose: (weekId: string, choices: GroceryChoicesInput["choices"]) =>
    request(groceryReviewSchema, `/weeks/${weekId}/groceries/choices`, { method: "PUT", body: { choices } }),
  seenCameOff: (weekId: string) => request(groceryReviewSchema, `/weeks/${weekId}/groceries/came-off`, { method: "DELETE" }),
};

const planKey = (week: WeekView | undefined) =>
  week ? week.slots.map((s) => `${s.date}${s.meal}${s.kind}${s.recipeId ?? ""}`).join(",") : "";

export const groceryKey = (weekId: string) => ["groceries", weekId] as const;

export const useGroceryReview = (weekId: string, week: WeekView | undefined) =>
  useQuery({
    queryKey: [...groceryKey(weekId), planKey(week)],
    queryFn: ({ signal }) => groceryApi.review(weekId, signal),
    enabled: !!week,
    placeholderData: (prev) => prev,
  });

export function withChoices(review: GroceryReview, choices: GroceryChoicesInput["choices"]): GroceryReview {
  const byKey = new Map(choices.map((c) => [c.key, c]));
  return {
    ...review,
    hasChoices: review.hasChoices || choices.length > 0,
    recipes: review.recipes.map((r) => ({
      ...r,
      rows: r.rows.map((row) => {
        const c = byKey.get(row.key);
        return c ? { ...row, choice: c.choice, swapName: c.choice === "swap" ? (c.swapName ?? null) : null } : row;
      }),
    })),
  };
}

export function useChoose(weekId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (choices: GroceryChoicesInput["choices"]) => groceryApi.choose(weekId, choices),
    onMutate: async (choices) => {
      await qc.cancelQueries({ queryKey: groceryKey(weekId) });
      const before = qc.getQueriesData<GroceryReview>({ queryKey: groceryKey(weekId) });
      for (const [key, data] of before) if (data) qc.setQueryData(key, withChoices(data, choices));
      return { before };
    },
    onError: (_e, _v, ctx) => {
      for (const [key, data] of ctx?.before ?? []) qc.setQueryData(key, data);
    },
    onSuccess: (review) => {
      for (const [key] of qc.getQueriesData<GroceryReview>({ queryKey: groceryKey(weekId) })) qc.setQueryData(key, review);
      void qc.invalidateQueries({ queryKey: shoppingKey(weekId) });
    },
  });
}

export function useSeenCameOff(weekId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => groceryApi.seenCameOff(weekId),
    onSuccess: (review) => {
      for (const [key] of qc.getQueriesData<GroceryReview>({ queryKey: groceryKey(weekId) })) qc.setQueryData(key, review);
    },
  });
}
