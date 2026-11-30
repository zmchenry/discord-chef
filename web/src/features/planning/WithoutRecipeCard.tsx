import { useState } from "react";

import { Button, TextField } from "../../components/ui";
import { LINK_ERROR, splitTyped, toTyped, type TypedMeal } from "./typedMeal";

// The "Without a recipe" card under the slot picker's search field. It starts as
// one row: a button that adds the search text as it is, and a smaller one that
// opens the form. In the form each field follows the search text until the
// person types in it; after that it's theirs. Editing (initial) opens the form.
export function WithoutRecipeCard({
  query,
  initial,
  onAdd,
  submitLabel = "Add",
}: {
  query: string;
  initial: TypedMeal | undefined;
  onAdd: (meal: TypedMeal) => void;
  submitLabel?: string;
}) {
  const [typedName, setTypedName] = useState<string | null>(null);
  const [typedLink, setTypedLink] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState(!!initial);
  const [focus, setFocus] = useState<"name" | "link" | null>(null);

  const fromQuery = initial
    ? { name: initial.freeText ?? "", link: initial.linkUrl ?? "" }
    : splitTyped(query);
  const name = typedName ?? fromQuery.name;
  const link = typedLink ?? fromQuery.link;

  function add() {
    const result = toTyped(name, link);
    if (result.ok) {
      setError("");
      onAdd(result.value);
    } else {
      setError(result.error);
      setExpanded(true);
    }
  }

  const isLink = !!fromQuery.link;
  const nameError = error && error !== LINK_ERROR ? error : undefined;
  const linkError = error === LINK_ERROR ? error : undefined;

  if (!expanded) {
    return (
      <div className="flex min-w-0 gap-2">
        <Button
          variant="secondary"
          className="min-w-0 flex-1 justify-start"
          disabled={!query.trim()}
          aria-label={isLink ? "Add this link without a recipe" : `Add \u201c${fromQuery.name.trim()}\u201d without a recipe`}
          onClick={add}
        >
          {isLink ? (
            <span aria-hidden="true" className="min-w-0 truncate">
              Add this link
            </span>
          ) : (
            <span aria-hidden="true" className="flex min-w-0">
              <span className="shrink-0">Add &ldquo;</span>
              <span className="truncate">{fromQuery.name.trim()}</span>
              <span className="shrink-0">&rdquo;</span>
            </span>
          )}
          <span aria-hidden="true" className="shrink-0 text-sm font-normal text-muted">
            no recipe
          </span>
        </Button>
        <Button
          variant="ghost"
          className="shrink-0 text-sm"
          onClick={() => {
            setFocus(isLink ? "name" : "link");
            setExpanded(true);
          }}
        >
          {isLink ? "With a name" : "With a link"}
        </Button>
      </div>
    );
  }

  return (
    <form
      noValidate
      aria-labelledby="without-recipe-heading"
      className="grid min-w-0 gap-3 rounded-sm bg-surface p-3"
      onSubmit={(e) => {
        e.preventDefault();
        add();
      }}
    >
      <h3 id="without-recipe-heading" className="m-0 text-sm font-semibold">
        Without a recipe
      </h3>
      <TextField
        label="Name"
        maxLength={120}
        autoFocus={focus === "name"}
        error={nameError}
        value={name}
        onChange={(e) => {
          setTypedName(e.target.value);
          setError("");
        }}
      />
      <TextField
        label="Link"
        type="text"
        inputMode="url"
        autoCapitalize="none"
        autoCorrect="off"
        placeholder="https://"
        value={link}
        autoFocus={focus === "link"}
        error={linkError}
        onChange={(e) => {
          setTypedLink(e.target.value);
          setError("");
        }}
      />
      <Button type="submit" disabled={!name.trim() && !link.trim()}>
        {submitLabel}
      </Button>
    </form>
  );
}
