import type { ReactNode } from "react";
import { Link } from "react-router-dom";

import type { HistoryEntryWire } from "../../../../shared/mealHistory";
import { cx } from "../../lib/cx";
import { entryPlanned, entryRecipePath, entryTitle } from "./format";

/** The thumbnail and title block: a link to the recipe when one was eaten, else plain. */
export function EntryLink({ entry, children }: { entry: HistoryEntryWire; children: ReactNode }) {
  const path = entryRecipePath(entry);
  const row = "flex min-w-0 flex-1 items-center gap-3";
  if (!path) return <div className={row}>{children}</div>;
  return (
    <Link to={path} className={cx(row, "group text-text no-underline")}>
      {children}
    </Link>
  );
}

export function EntryTitle({ entry, muted = false }: { entry: HistoryEntryWire; muted?: boolean }) {
  const planned = entryPlanned(entry);
  return (
    <>
      <span className={cx("block truncate font-semibold group-hover:underline", muted && "text-muted")}>{entryTitle(entry)}</span>
      {planned && <span className="block truncate text-sm text-muted">planned: {planned}</span>}
    </>
  );
}
