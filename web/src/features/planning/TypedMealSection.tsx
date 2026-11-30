import { ExternalLink } from "lucide-react";
import { useNavigate } from "react-router-dom";

import type { WeekSlot } from "../../../../shared/planningApi";
import { Button } from "../../components/ui";
import { cx } from "../../lib/cx";
import { pill, slotTitle } from "./format";
import type { RecipeForSlot } from "./typedMeal";

// "instagram.com/reel/Cx123/": the host without www. and the path.
function shortLink(linkUrl: string): string {
  try {
    const u = new URL(linkUrl);
    return `${u.hostname.replace(/^www\./, "")}${u.pathname === "/" ? "" : u.pathname}`;
  } catch {
    return linkUrl;
  }
}

// The top of the slot sheet for a typed meal: its name, its link with a way to
// open it, and Edit. With `weekId`, also "Make this a recipe".
export function TypedMealSection({
  slot,
  weekId,
  editing,
  onEdit,
}: {
  slot: WeekSlot;
  weekId?: string;
  editing?: boolean;
  onEdit: () => void;
}) {
  const navigate = useNavigate();
  const titleId = `typed-${slot.date}-${slot.meal}`;
  const makeRecipe = (forSlot: RecipeForSlot) => navigate("/recipes/new", { state: { forSlot } });
  return (
    <section aria-labelledby={titleId} className="grid gap-2 rounded-sm bg-surface p-3">
      <h3 id={titleId} className="m-0 line-clamp-2 font-body text-base font-semibold leading-snug">
        {slotTitle(slot)}
      </h3>
      {slot.linkUrl && (
        <div className="flex items-center gap-2">
          <span className="min-w-0 flex-1 truncate text-sm text-muted">{shortLink(slot.linkUrl)}</span>
          <a
            href={slot.linkUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={cx(pill, "shrink-0 bg-transparent text-primary no-underline shadow-[inset_0_0_0_1.5px_currentColor]")}
          >
            <ExternalLink size={16} aria-hidden="true" />
            Open link
          </a>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" aria-expanded={editing} onClick={onEdit}>
          Edit
        </Button>
        {weekId && (
          <Button
            variant="secondary"
            onClick={() =>
              makeRecipe({ weekId, date: slot.date, meal: slot.meal, freeText: slot.freeText, linkUrl: slot.linkUrl })
            }
          >
            Make this a recipe
          </Button>
        )}
      </div>
    </section>
  );
}
