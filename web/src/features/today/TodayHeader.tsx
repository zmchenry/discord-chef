import { Ellipsis } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";

export function TodayHeader({ eyebrow, title, children }: { eyebrow: ReactNode; title: ReactNode; children?: ReactNode }) {
  return (
    <header className="grid gap-1 px-4 pb-3 pt-4">
      <div className="flex items-center justify-between gap-2">
        <p className="m-0 min-w-0 truncate text-sm font-semibold text-muted">{eyebrow}</p>
        <Link
          to="/more"
          aria-label="More"
          className="pressable -my-2 -mr-2 grid size-11 shrink-0 place-items-center rounded-full text-text hover:bg-surface-2"
        >
          <Ellipsis size={22} aria-hidden="true" />
        </Link>
      </div>
      <h1 className="m-0 text-3xl leading-tight">{title}</h1>
      {children}
    </header>
  );
}
