import { useMutation, useMutationState, useQueryClient } from "@tanstack/react-query";

import type { OrganizeProposal } from "../../../../shared/recipePresentation";
import { defaultShoppingWeek } from "../../../../shared/shopping/week";
import { keys } from "../../lib/queries";
import { shoppingApi } from "../shopping/api";
import { shoppingKey } from "../shopping/queries";
import { organizeApi } from "./api";

const ORGANIZE = ["organize"];

// Saves an organization (the previewed proposal, or a fresh one from
// Claude) and puts the result in the recipe cache. The callbacks live on
// the mutation, so a save started on the form still lands after it has
// navigated to the recipe.
export function useOrganize() {
  const qc = useQueryClient();
  return useMutation({
    mutationKey: ORGANIZE,
    mutationFn: ({ id, proposal }: { id: string; proposal?: OrganizeProposal }) => organizeApi.apply(id, proposal),
    onSuccess: (recipe) => {
      qc.setQueryData(keys.recipe(recipe.id), recipe);
      void qc.invalidateQueries({ queryKey: [...keys.recipes, "list"] });
    },
  });
}

// True while this recipe is being organized anywhere in the app.
export function useOrganizing(id: string): boolean {
  const pending = useMutationState({
    filters: { mutationKey: ORGANIZE, status: "pending" },
    select: (m) => (m.state.variables as { id: string } | undefined)?.id,
  });
  return pending.includes(id);
}


// Adds the recipe's ingredients to this week's shopping list (the first list
// when the week has two trips), building the list first if there is none.
export function useAddToGroceries() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (recipeId: string) => {
      const weekId = defaultShoppingWeek(new Date());
      let week = await shoppingApi.week(weekId);
      if (!week.lists.length) week = await shoppingApi.generate(weekId);
      const list = week.lists[0];
      if (!list) throw new Error("This week has no shopping list yet.");
      week = await shoppingApi.addRecipe(list.id, recipeId);
      qc.setQueryData(shoppingKey(weekId), week);
      return { weekId };
    },
  });
}
