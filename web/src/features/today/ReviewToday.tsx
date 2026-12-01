import { Link } from "react-router-dom";

import { reviewProgress, type GroceryReview } from "../../../../shared/groceryReview";
import { addDays, WEEKDAY_LONG, weekdayOf, type WeekView } from "../../../../shared/planningApi";
import { LinkButton, Card } from "../../components/ui";
import { dayName, shortDate } from "../planning/format";
import type { TodayDay } from "./moment";
import { TodayHeader } from "./TodayHeader";

export function ReviewToday({ week, review, day }: { week: WeekView; review: GroceryReview; day: TodayDay }) {
  const dinners = review.recipes.filter((r) => r.meal === "dinner");
  const others = review.recipes.filter((r) => r.meal !== "dinner");
  const { done, total } = reviewProgress(review);
  const href = `/week?week=${week.id}&review=1`;

  return (
    <>
      <TodayHeader eyebrow={WEEKDAY_LONG[weekdayOf(day.date)]} title="Groceries for next week">
        <p className="m-0 text-sm text-muted">
          {shortDate(week.id)} – {shortDate(addDays(week.id, 6))} · {done ? `${done} of ${total} recipes reviewed` : "all 7 dinners picked"}
        </p>
      </TodayHeader>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 px-4">
        <Card className="overflow-hidden">
          <ul className="m-0 grid list-none divide-y divide-border p-0" aria-label="Dinners">
            {dinners.map((r) => (
              <li key={r.recipeId}>
                <Link to={href} className="pressable flex min-h-14 items-center gap-3 px-3 py-2 text-text no-underline">
                  <span className="w-9 shrink-0 text-sm font-semibold text-muted">{dayName(r.date)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{r.title}</span>
                    <span className="block text-xs text-muted">
                      {r.rows.length} ingredient{r.rows.length === 1 ? "" : "s"}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
        {others.length > 0 && (
          <p className="m-0 text-sm text-muted">Then {others.map((r) => r.title).join(", ")} for breakfasts and lunches.</p>
        )}
        <LinkButton to={href} className="w-full">
          {done ? "Keep reviewing" : "Review groceries"}
        </LinkButton>
      </div>
    </>
  );
}
