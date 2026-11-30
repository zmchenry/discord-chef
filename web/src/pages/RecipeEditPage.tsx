import { ArrowLeft } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";

import { Button, LinkButton, StateMessage, TextAreaField, TextField } from "../components/ui";
import {
  emptyForm,
  formToInput,
  recipeToForm,
  validateForm,
  type FormBase,
  type FormErrors,
  type RecipeFormValues,
} from "../lib/recipeForm";
import { ApiError } from "../lib/api";
import { useRecipe, useSaveRecipe } from "../lib/queries";
import { ImportedNotice } from "../features/linkImport/ImportedNotice";
import { draftToForm, importedDraftFrom, withDraftExtras, type ImportedDraft } from "../features/linkImport/draft";
import { dayName, MEAL_LABEL } from "../features/planning/format";
import { useFillSlot } from "../features/planning/queries";
import { recipeForSlotFrom, type RecipeForSlot } from "../features/planning/typedMeal";
import { useOrganize } from "../features/recipePresentation/queries";

// /recipes/new and /recipes/:id/edit.
export function RecipeEditPage() {
  const { id } = useParams();
  const existing = useRecipe(id);
  const { state } = useLocation();
  const imported = importedDraftFrom(state);
  const forSlot = id ? undefined : recipeForSlotFrom(state);
  if (id && existing.isPending) return <StateMessage title="Loading…" />;
  if (id && existing.isError) return <StateMessage title="Couldn't load this recipe">{existing.error.message}</StateMessage>;
  // On an edit, only the voice/text import (a draft built on this recipe)
  // may prefill the form.
  const prefill = id && imported?.via !== "text" ? undefined : imported;
  return <RecipeForm key={id ?? "new"} base={existing.data} imported={prefill} forSlot={forSlot} />;
}

// `imported`: a draft from an import, prefilled and carried through. With
// `base` too, it is that recipe with spoken ingredients and steps merged in.
// `forSlot`: a typed meal being made into a recipe. The form starts from its
// name and link, and the saved recipe takes its place in the week.
export function RecipeForm({
  base,
  imported,
  forSlot,
}: {
  base?: FormBase;
  imported?: ImportedDraft;
  forSlot?: RecipeForSlot;
}) {
  const [values, setValues] = useState<RecipeFormValues>(() =>
    imported
      ? draftToForm(imported.draft)
      : base
        ? recipeToForm(base)
        : forSlot
          ? { ...emptyForm, title: forSlot.freeText ?? "", sourceUrl: forSlot.linkUrl ?? "" }
          : emptyForm,
  );
  const [errors, setErrors] = useState<FormErrors>({});
  const save = useSaveRecipe(base?.id);
  const fill = useFillSlot();
  const organize = useOrganize();
  const navigate = useNavigate();

  // To the week when the recipe went into the slot; else, or when that
  // failed, to the recipe.
  const goTo = (recipeId: string) => {
    const toRecipe = () => navigate(`/recipes/${recipeId}`, { replace: true });
    if (!forSlot) return toRecipe();
    fill.mutate(
      { forSlot, recipeId },
      {
        onSuccess: (filled) => (filled ? navigate(`/week?week=${forSlot.weekId}`, { replace: true }) : toRecipe()),
        onError: toRecipe,
      },
    );
  };

  const bind = (key: keyof RecipeFormValues) => ({
    name: key,
    value: values[key],
    error: errors[key],
    onChange: (e: { target: { value: string } }) => setValues((v) => ({ ...v, [key]: e.target.value })),
  });

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const found = validateForm(values);
    setErrors(found);
    if (Object.keys(found).length) return;
    const input = formToInput(values, base);
    save.mutate(imported ? withDraftExtras(input, imported.draft) : input, {
      onSuccess: (recipe) => {
        // An imported recipe is tidied up by AI in the background; with no
        // AI configured this quietly does nothing.
        if (imported) organize.mutate({ id: recipe.id });
        goTo(recipe.id);
      },
    });
  };

  const backTo = forSlot ? `/week?week=${forSlot.weekId}` : base ? `/recipes/${base.id}` : "/recipes";
  const existingId = save.error instanceof ApiError ? save.error.existingId : undefined;
  const busy = save.isPending || fill.isPending;

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-4 px-4 pt-3" aria-labelledby="recipe-form-title">
      <div className="flex items-center gap-2">
        <LinkButton to={backTo} variant="ghost" aria-label="Cancel" className="-ml-3 px-3">
          <ArrowLeft size={20} aria-hidden="true" />
        </LinkButton>
        <h1 id="recipe-form-title" className="m-0 text-2xl">
          {base ? "Edit recipe" : "New recipe"}
        </h1>
      </div>

      {imported && <ImportedNotice imported={imported} />}

      <TextField label="Title" required autoComplete="off" {...bind("title")} />
      <TextField label="Tags" hint="Comma-separated, e.g. dinner, fast" autoComplete="off" {...bind("tags")} />

      <div className="grid grid-cols-3 gap-3">
        <TextField label="Servings" inputMode="numeric" {...bind("servings")} />
        <TextField label="Prep min" inputMode="numeric" {...bind("prepMinutes")} />
        <TextField label="Cook min" inputMode="numeric" {...bind("cookMinutes")} />
      </div>

      <TextAreaField label="Ingredients" hint="One per line" rows={6} {...bind("ingredients")} />
      <TextAreaField label="Steps" hint="One per line" rows={6} {...bind("instructions")} />
      <TextField label="Source link" type="url" inputMode="url" placeholder="https://" {...bind("sourceUrl")} />

      {save.isError &&
        (existingId ? (
          <>
            <p role="alert" className="m-0 font-semibold text-danger">
              A recipe with this title already exists.{" "}
              <Link to={`/recipes/${existingId}`} className="inline-flex min-h-11 items-center text-primary">
                Open it
              </Link>
            </p>
            {forSlot && (
              <Button variant="secondary" className="justify-self-start" disabled={busy} onClick={() => goTo(existingId)}>
                Use it for {dayName(forSlot.date)} {MEAL_LABEL[forSlot.meal].toLowerCase()}
              </Button>
            )}
          </>
        ) : (
          <p role="alert" className="m-0 font-semibold text-danger">
            Couldn't save: {save.error.message}
          </p>
        ))}

      <div className="flex gap-3 pb-4">
        <Button type="submit" disabled={busy} className="flex-1">
          {busy ? "Saving…" : "Save recipe"}
        </Button>
        <LinkButton to={backTo} variant="secondary">
          Cancel
        </LinkButton>
      </div>
    </form>
  );
}
