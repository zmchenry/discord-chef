import { displayIngredientName } from "../../../../shared/normalize";
import type { ShoppingItemView } from "../../../../shared/shopping";
import { Card } from "../../components/ui";
import { Fold } from "../shopping/Fold";

export function AlreadyHave({ items, onNeed }: { items: ShoppingItemView[]; onNeed: (item: ShoppingItemView) => void }) {
  const preview = items.slice(0, 4).map((i) => i.name).join(", ") + (items.length > 4 ? "…" : "");
  return (
    <Fold title="Already have" count={items.length} preview={preview} quiet>
      <Card className="overflow-hidden">
        <ul className="m-0 list-none p-0">
          {items.map((item) => (
            <li key={item.id} className="flex min-h-14 items-center gap-3 border-b border-border py-1.5 pl-3.5 pr-2 last:border-b-0">
              <span className="grid min-w-0 flex-1 leading-tight">
                <span className="font-bold text-muted">{displayIngredientName(item.name)}</span>
                <span className="text-[13px] tabular-nums text-muted">
                  {[item.haveThisWeek ? "Have this week" : "Always on hand", item.amount].filter(Boolean).join(" · ")}
                </span>
              </span>
              <button
                type="button"
                onClick={() => onNeed(item)}
                aria-label={`Need ${displayIngredientName(item.name)}`}
                className="pressable min-h-11 shrink-0 rounded-full px-3 text-sm font-semibold text-muted hover:bg-surface-2"
              >
                Need it
              </button>
            </li>
          ))}
        </ul>
      </Card>
    </Fold>
  );
}
