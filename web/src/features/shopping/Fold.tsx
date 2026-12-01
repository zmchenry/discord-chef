import { ChevronRight } from "lucide-react";
import { useId, useState, type ReactNode } from "react";

import { cx } from "../../lib/cx";

export function Fold({
  title,
  count,
  preview,
  quiet,
  children,
}: {
  title: string;
  count: number;
  preview?: string;
  quiet?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const bodyId = useId();
  if (count === 0) return null;
  return (
    <section className="grid min-w-0 gap-1.5" aria-label={title}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={bodyId}
        onClick={() => setOpen(!open)}
        className={cx(
          "pressable flex min-h-12 min-w-0 items-center justify-between gap-3 rounded-md px-3.5 text-left text-[15px] text-muted",
          quiet ? "border border-dashed border-border" : "bg-surface",
        )}
      >
        <span className="min-w-0 truncate">
          <b className="text-text">{title}</b> · {count}
          {preview && !open ? ` · ${preview}` : ""}
        </span>
        <ChevronRight size={18} aria-hidden="true" className={cx("shrink-0 transition-transform motion-reduce:transition-none", open && "rotate-90")} />
      </button>
      {open && (
        <div id={bodyId} className="grid gap-1.5">
          {children}
        </div>
      )}
    </section>
  );
}
