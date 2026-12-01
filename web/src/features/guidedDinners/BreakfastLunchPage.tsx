import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Plus, Search, X } from "lucide-react";
import { useDeferredValue, useEffect, useState } from "react";

import type { BreakfastLunchSettings, BreakfastOption, RecipeRef } from "../../../../shared/guidedDinners";
import { LIST_MAX, MAKE_AHEAD_TAG } from "../../../../shared/planning/breakfastLunch";
import { WEEKDAY_LONG } from "../../../../shared/planningApi";
import type { RecipeSummary } from "../../../../shared/schema";
import { Button, Card, PageHeader, StateMessage } from "../../components/ui";
import { cx } from "../../lib/cx";
import { useRecipes } from "../../lib/queries";
import { BackToMore } from "../planning/SettingsLink";
import { guidedApi, guidedKeys, useBreakfastLunchSettings } from "./api";
import { timeLabel } from "./breakfast";

interface Draft {
  weekday: BreakfastOption[];
  weekend: BreakfastOption[];
  outDays: number[];
  staples: RecipeRef[];
}

const draftOf = (s: BreakfastLunchSettings): Draft => ({
  weekday: s.weekdayBreakfasts,
  weekend: s.weekendBreakfasts,
  outDays: s.outDays,
  staples: s.lunchStaples,
});

const toOption = (r: RecipeSummary): BreakfastOption => ({
  id: r.id,
  title: r.title,
  icon: r.icon,
  minutes: r.prepMinutes !== null || r.cookMinutes !== null ? (r.prepMinutes ?? 0) + (r.cookMinutes ?? 0) : null,
  makeAhead: r.tags.includes(MAKE_AHEAD_TAG),
  lastHad: null,
});

export function BreakfastLunchPage() {
  const qc = useQueryClient();
  const settings = useBreakfastLunchSettings();
  const [draft, setDraft] = useState<Draft | null>(null);
  useEffect(() => {
    if (settings.data && !draft) setDraft(draftOf(settings.data));
  }, [settings.data, draft]);

  const save = useMutation({
    mutationFn: () =>
      guidedApi.saveSettings({
        weekdayBreakfasts: draft!.weekday.map((r) => r.id),
        weekendBreakfasts: draft!.weekend.map((r) => r.id),
        outDays: draft!.outDays,
        lunchStaples: draft!.staples.map((r) => r.id),
      }),
    onSuccess: (saved) => {
      qc.setQueryData(guidedKeys.settings, saved);
      setDraft(draftOf(saved));
    },
  });
  const change = (next: Partial<Draft>) => {
    setDraft((d) => (d ? { ...d, ...next } : d));
    save.reset();
  };
  const onEither = new Set([...(draft?.weekday ?? []), ...(draft?.weekend ?? [])].map((r) => r.id));

  return (
    <>
      <BackToMore />
      <PageHeader title="Breakfast & lunch" />
      <p className="m-0 px-4 pb-3 text-muted">
        Plan dinners picks breakfasts from these lists, and never the same one twice in a week.
        {settings.data?.breakfastsAreDefault && " Not saved yet: these come from your recipes' tags."}
      </p>
      {!draft ? (
        settings.isError ? (
          <StateMessage title="Couldn't load settings">{settings.error.message}</StateMessage>
        ) : (
          <StateMessage title="Loading…" />
        )
      ) : (
        <form
          className="grid grid-cols-1 gap-4 px-4 pb-6 lg:max-w-2xl"
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate();
          }}
        >
          <Card className="grid gap-2 p-4">
            <h2 className="m-0 text-lg">Usually out</h2>
            <div className="flex gap-1.5">
              {WEEKDAY_LONG.map((day, i) => {
                const on = draft.outDays.includes(i);
                return (
                  <button
                    key={day}
                    type="button"
                    aria-pressed={on}
                    aria-label={`Usually out on ${day}`}
                    onClick={() => change({ outDays: on ? draft.outDays.filter((d) => d !== i) : [...draft.outDays, i].sort() })}
                    className={cx(
                      "pressable min-h-11 flex-1 rounded-sm text-sm font-bold",
                      on ? "bg-accent text-bg" : "bg-surface-2 text-muted",
                    )}
                  >
                    {day[0]}
                  </button>
                );
              })}
            </div>
            <p className="m-0 text-sm text-muted">These mornings start as Out each week.</p>
          </Card>
          <BreakfastList
            title="Weekdays"
            hint="10 minutes or less, or made ahead."
            items={draft.weekday}
            exclude={onEither}
            onChange={(weekday) => change({ weekday })}
          />
          <BreakfastList title="Weekends" items={draft.weekend} exclude={onEither} onChange={(weekend) => change({ weekend })} />
          <StaplesPicker
            hint={settings.data?.staplesIsDefault ? "Not set yet: this is the default. Save to keep it, or change it." : "Taken in turn when there are no leftovers."}
            items={draft.staples}
            onChange={(staples) => change({ staples })}
          />
          {save.isError && <p className="m-0 font-semibold text-danger">{save.error.message}</p>}
          <Button type="submit" disabled={save.isPending}>
            {save.isPending ? "Saving…" : save.isSuccess ? "Saved" : "Save"}
          </Button>
        </form>
      )}
    </>
  );
}

function BreakfastList({
  title,
  hint,
  items,
  exclude,
  onChange,
}: {
  title: string;
  hint?: string;
  items: BreakfastOption[];
  exclude: Set<string>;
  onChange: (items: BreakfastOption[]) => void;
}) {
  const [adding, setAdding] = useState(false);
  const [q, setQ] = useState("");
  const query = useDeferredValue(q);
  const recipes = useRecipes({ tag: "breakfast", q: query.trim() || undefined });
  const options = (recipes.data ?? []).filter((r) => !exclude.has(r.id)).slice(0, 6);
  const noun = title === "Weekdays" ? "weekday" : "weekend";

  return (
    <Card className="grid grid-cols-1 gap-2 p-4">
      <div>
        <h2 className="m-0 text-lg">{title}</h2>
        {hint && <p className="m-0 text-sm text-muted">{hint}</p>}
      </div>
      {items.length === 0 ? (
        <p className="m-0 text-sm text-muted">None yet.</p>
      ) : (
        <ul className="m-0 grid list-none grid-cols-1 p-0">
          {items.map((r) => {
            const time = timeLabel(r);
            return (
              <li key={r.id} className="flex min-h-11 items-center gap-2 border-b border-border last:border-b-0">
                <span className="min-w-0 flex-1 truncate font-semibold">{r.title}</span>
                {time && <span className="shrink-0 text-sm text-muted">{time}</span>}
                <IconButton label={`Remove ${r.title}`} onClick={() => onChange(items.filter((x) => x.id !== r.id))}>
                  <X size={18} />
                </IconButton>
              </li>
            );
          })}
        </ul>
      )}
      {items.length >= LIST_MAX ? (
        <p className="m-0 text-sm text-muted">That's the most it holds. Remove one to add another.</p>
      ) : !adding ? (
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="pressable flex min-h-11 items-center gap-1.5 self-start bg-transparent px-0 font-bold text-primary"
        >
          <Plus size={18} aria-hidden="true" /> Add a {noun} breakfast
        </button>
      ) : (
        <div className="grid grid-cols-1 gap-1.5">
          <SearchField value={q} onChange={setQ} label={`Search breakfast recipes for ${title.toLowerCase()}`} />
          <ul className="m-0 grid list-none grid-cols-1 gap-1 p-0">
            {options.map((r) => (
              <li key={r.id}>
                <AddRow title={r.title} onClick={() => onChange([...items, toOption(r)])} />
              </li>
            ))}
            {recipes.data && options.length === 0 && (
              <li className="px-2 text-sm text-muted">No {query.trim() ? "matching" : "more"} breakfast recipes.</li>
            )}
          </ul>
        </div>
      )}
    </Card>
  );
}

function StaplesPicker({ hint, items, onChange }: { hint: string; items: RecipeRef[]; onChange: (items: RecipeRef[]) => void }) {
  const [q, setQ] = useState("");
  const query = useDeferredValue(q);
  const recipes = useRecipes({ tag: "lunch", q: query.trim() || undefined });
  const move = (i: number, by: number) => {
    const next = [...items];
    const [x] = next.splice(i, 1);
    next.splice(i + by, 0, x!);
    onChange(next);
  };
  const options = (recipes.data ?? []).filter((r) => !items.some((x) => x.id === r.id)).slice(0, 6);

  return (
    <Card className="grid grid-cols-1 gap-3 p-4">
      <div>
        <h2 className="m-0 text-lg">Lunch staples</h2>
        <p className="m-0 text-sm text-muted">{hint}</p>
      </div>
      {items.length === 0 ? (
        <p className="m-0 text-sm text-muted">Nothing yet. Add one below.</p>
      ) : (
        <ol className="m-0 grid list-none grid-cols-1 gap-1.5 p-0">
          {items.map((r, i) => (
            <li key={r.id} className="flex items-center gap-1 rounded-sm bg-surface-2 py-0.5 pl-3">
              <span className="w-5 shrink-0 text-sm font-bold text-muted">{i + 1}</span>
              <span className="min-w-0 flex-1 truncate font-semibold">
                {r.icon ? `${r.icon} ` : ""}
                {r.title}
              </span>
              <IconButton label={`Move ${r.title} up`} disabled={i === 0} onClick={() => move(i, -1)}>
                <ArrowUp size={18} />
              </IconButton>
              <IconButton label={`Move ${r.title} down`} disabled={i === items.length - 1} onClick={() => move(i, 1)}>
                <ArrowDown size={18} />
              </IconButton>
              <IconButton label={`Remove ${r.title}`} onClick={() => onChange(items.filter((x) => x.id !== r.id))}>
                <X size={18} />
              </IconButton>
            </li>
          ))}
        </ol>
      )}
      {items.length >= LIST_MAX ? (
        <p className="m-0 text-sm text-muted">That's the most it holds. Remove one to add another.</p>
      ) : (
        <div className="grid grid-cols-1 gap-1.5">
          <SearchField value={q} onChange={setQ} label="Search lunch recipes" />
          <ul className="m-0 grid list-none grid-cols-1 gap-1 p-0">
            {options.map((r) => (
              <li key={r.id}>
                <AddRow
                  title={`${r.icon ? `${r.icon} ` : ""}${r.title}`}
                  onClick={() => onChange([...items, { id: r.id, title: r.title, icon: r.icon }])}
                />
              </li>
            ))}
            {recipes.data && options.length === 0 && (
              <li className="px-2 text-sm text-muted">No {query.trim() ? "matching " : "more "}lunch recipes.</li>
            )}
          </ul>
        </div>
      )}
    </Card>
  );
}

function SearchField({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  return (
    <label className="flex min-h-11 items-center gap-2 rounded-sm border border-border bg-surface px-3 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary">
      <Search size={18} className="shrink-0 text-muted" aria-hidden="true" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Search recipes"
        aria-label={label}
        className="min-h-11 w-full border-0 bg-transparent text-base text-text outline-none placeholder:text-muted"
      />
    </label>
  );
}

function AddRow({ title, onClick }: { title: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="pressable flex min-h-11 w-full items-center gap-2 rounded-sm bg-transparent px-2 text-left text-text hover:bg-surface-2"
    >
      <Plus size={18} className="shrink-0 text-primary" aria-hidden="true" />
      <span className="min-w-0 flex-1 truncate">{title}</span>
    </button>
  );
}

function IconButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="pressable grid size-11 shrink-0 place-items-center rounded-full bg-transparent text-text disabled:opacity-30"
    >
      {children}
    </button>
  );
}
