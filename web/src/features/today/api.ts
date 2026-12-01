import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRef } from "react";

import { foodLogApi } from "../foodLog/api";
import { logMeal } from "../mealHistory/api";
import { logPlan, type LogRow } from "./log";

export function useSaveToday(date: string, saved: Set<string>) {
  const qc = useQueryClient();
  const done = useRef(saved);
  return useMutation({
    mutationFn: async ({ rows, extra, person }: { rows: LogRow[]; extra: string; person: string | null }) => {
      const plan = logPlan(date, rows, extra, done.current);
      if (!plan.ok) throw new Error(plan.error);
      if (plan.food.length > 0 && !person) throw new Error("Pick which one you are first.");
      await Promise.all(plan.history.map(logMeal)).catch((e: Error) => {
        throw new Error(`Couldn't save the meals: ${e.message}`);
      });
      for (const f of plan.food) {
        try {
          const parsed = await foodLogApi.parse(f.text, f.meal);
          const items = parsed.items.map(({ recipeTitle: _t, ...item }) => ({ ...item, meal: f.meal }));
          if (items.length > 0) await foodLogApi.save({ date, people: [person!], items });
          done.current.add(f.key);
        } catch (e) {
          throw new Error(`Saved the meals, but couldn't log "${f.text}": ${(e as Error).message}`);
        }
      }
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["history"] });
      void qc.invalidateQueries({ queryKey: ["food-log"] });
      void qc.invalidateQueries({ queryKey: ["nutrition"] });
    },
  });
}
