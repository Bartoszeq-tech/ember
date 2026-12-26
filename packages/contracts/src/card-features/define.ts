import type { z } from "zod";

/**
 * A card feature is a piece of data a card can carry, like a description or a due date. It's stored on the
 * card under its key, validated with `schema` on every write, and removed by saving `null`.
 *
 * `face` picks the little bit the front of the card shows (a badge, a count). It runs on the server when the
 * board loads, so the board never ships every card's full data; return null to show nothing.
 *
 * `settings` is optional board-wide configuration shared by all cards, like the board's set of labels or its
 * custom field definitions. It's stored on the board and starts as `settings.default`.
 */
/**
 * What happens when two people change the same feature of a card at once:
 * "merge" (the default) combines both changes, item by item and field by field;
 * "replace" keeps the last one, for values that are a single choice;
 * "ask" refuses the second save, so its author can compare the two. For longer text.
 */
export type CardFeatureConcurrency = "merge" | "replace" | "ask";

export type CardFeatureDefinition<
  Schema extends z.ZodTypeAny = z.ZodTypeAny,
  Face = unknown,
  Settings extends z.ZodTypeAny = z.ZodTypeAny,
> = {
  schema: Schema;
  face?: (value: z.infer<Schema>) => Face | null;
  settings?: { schema: Settings; default: z.infer<Settings> };
  concurrency?: CardFeatureConcurrency;
};

export function defineCardFeature<Schema extends z.ZodTypeAny, Face = never, Settings extends z.ZodTypeAny = z.ZodNever>(
  definition: CardFeatureDefinition<Schema, Face, Settings>,
) {
  return definition;
}

// Short ids made up by the client for things inside a feature (labels, checklist items, field options)
export const LOCAL_ID_PATTERN = /^[a-zA-Z0-9_-]{1,40}$/;
