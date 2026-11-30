import { useState } from "react";

import { Button, TextField } from "../../components/ui";
import { splitTyped, toTyped, type TypedMeal } from "./typedMeal";

// The "Without a recipe" card under the slot picker's search field. Each field
// follows the search text until the person types in it; after that it's theirs.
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
    }
  }

  return (
    <form
      noValidate
      aria-labelledby="without-recipe-heading"
      className="grid gap-3 rounded-sm bg-surface p-3"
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
        error={error || undefined}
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
