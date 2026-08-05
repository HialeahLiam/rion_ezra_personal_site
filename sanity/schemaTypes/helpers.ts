import type {
  ConditionalPropertyCallbackContext,
  ValidationContext,
} from "sanity";

/**
 * Makes a field required only when the parent document's `kind` matches.
 *
 * Used by `mediaItem` so the either/or between an image and a video is enforced
 * by the schema rather than left to whoever is filling the form.
 */
export function requiredWhenKindIs(kind: "image" | "video", message: string) {
  return (value: unknown, context: ValidationContext) => {
    const documentKind = (context.document as { kind?: string } | undefined)
      ?.kind;
    if (documentKind !== kind) return true;
    return value ? true : message;
  };
}

/**
 * Hides a field unless the document is of the given media kind.
 *
 * Sanity's `hidden` is inverted — it is truthy when the field should disappear.
 */
export function hiddenUnlessKindIs(kind: "image" | "video") {
  return ({ document }: ConditionalPropertyCallbackContext) =>
    (document as { kind?: string } | undefined)?.kind !== kind;
}
