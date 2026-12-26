import { z } from "zod";
import { objectId } from "../common.js";
import { mergeChanges, sameValue } from "../merge.js";
import { assignees } from "./assignees.js";
import { checklist } from "./checklist.js";
import { cover } from "./cover.js";
import { customFields } from "./custom-fields.js";
import type { CardFeatureConcurrency } from "./define.js";
import { description } from "./description.js";
import { dueDate } from "./due-date.js";
import { labels } from "./labels.js";
import { links } from "./links.js";

/**
 * Every feature a card can have. The key is where the data is stored on the card and how the API names it;
 * the order is the order features appear in, both on the card's front and in its window.
 *
 * To add a feature: define it in its own file next to this one, list it here, then give it a UI in the
 * web app's card feature registry (the compiler points out where).
 */
export const CARD_FEATURES = {
  labels,
  assignees,
  dueDate,
  cover,
  customFields,
  description,
  checklist,
  links,
} satisfies Record<string, { schema: z.ZodTypeAny; face?: (value: never) => unknown; settings?: { schema: z.ZodTypeAny; default: unknown } }>;

export type CardFeatureKey = keyof typeof CARD_FEATURES;
export const CARD_FEATURE_KEYS = Object.keys(CARD_FEATURES) as [CardFeatureKey, ...CardFeatureKey[]];

export type CardFeatureValue<K extends CardFeatureKey> = z.infer<(typeof CARD_FEATURES)[K]["schema"]>;
export type CardFeatureFace<K extends CardFeatureKey> = NonNullable<
  ReturnType<NonNullable<(typeof CARD_FEATURES)[K]["face"]>>
>;

type Definitions = typeof CARD_FEATURES;
// Features with board-wide settings, and the shape of those settings
// (defineCardFeature types a feature without settings as having a ZodNever settings schema)
type SettingsSchema<K extends CardFeatureKey> = Definitions[K] extends { settings?: { schema: infer S extends z.ZodTypeAny } }
  ? S
  : z.ZodNever;
export type CardFeatureWithSettings = {
  [K in CardFeatureKey]: SettingsSchema<K> extends z.ZodNever ? never : K;
}[CardFeatureKey];
export type CardFeatureSettings<K extends CardFeatureWithSettings> = z.infer<SettingsSchema<K>>;
export type BoardFeatureSettings = { [K in CardFeatureWithSettings]: CardFeatureSettings<K> };

const settingsOf = (key: CardFeatureKey) =>
  (CARD_FEATURES[key] as { settings?: { schema: z.ZodTypeAny; default: unknown } }).settings;

export const CARD_FEATURES_WITH_SETTINGS = CARD_FEATURE_KEYS.filter((key) => settingsOf(key)) as [
  CardFeatureWithSettings,
  ...CardFeatureWithSettings[],
];

// A board's settings for every feature that has some, falling back to defaults for missing or outdated data
export function readBoardFeatureSettings(stored: unknown): BoardFeatureSettings {
  const source = stored && typeof stored === "object" ? (stored as Record<string, unknown>) : {};
  const settings: Record<string, unknown> = {};
  for (const key of CARD_FEATURES_WITH_SETTINGS) {
    const spec = settingsOf(key)!;
    const parsed = spec.schema.safeParse(source[key]);
    settings[key] = parsed.success ? parsed.data : spec.default;
  }
  return settings as BoardFeatureSettings;
}

/**
 * Saves one feature's settings on a board. The value is checked against that feature's settings schema.
 * `base` is what the editor saw before the change; with it, others' changes since then are kept (see mergeChanges).
 */
export const setBoardFeatureSettingsInput = z
  .object({ boardId: objectId, feature: z.enum(CARD_FEATURES_WITH_SETTINGS), value: z.unknown(), base: z.unknown() })
  .transform((input, ctx) => {
    const parsed = settingsOf(input.feature)!.schema.safeParse(input.value);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) ctx.addIssue({ ...issue, path: ["value", ...issue.path] });
      return z.NEVER;
    }
    return { ...input, value: parsed.data as unknown };
  });
export type SetBoardFeatureSettingsInput = z.input<typeof setBoardFeatureSettingsInput>;

// All of a card's feature data, as stored
export type CardFeatures = { [K in CardFeatureKey]?: CardFeatureValue<K> };
// What the front of the card shows for each feature that has something to show
export type CardFaces = { [K in CardFeatureKey]?: CardFeatureFace<K> };

const isFeatureKey = (key: string): key is CardFeatureKey => Object.hasOwn(CARD_FEATURES, key);

/**
 * Keeps only data that still matches a known feature. Stored data can outlive its feature (renamed or
 * removed in a later version), and none of that should reach the UI.
 */
export function readCardFeatures(stored: unknown): CardFeatures {
  const features: Record<string, unknown> = {};
  if (stored && typeof stored === "object") {
    for (const [key, value] of Object.entries(stored)) {
      if (!isFeatureKey(key)) continue;
      const parsed = CARD_FEATURES[key].schema.safeParse(value);
      if (parsed.success) features[key] = parsed.data;
    }
  }
  return features as CardFeatures;
}

export function cardFaces(features: CardFeatures): CardFaces {
  const faces: Record<string, unknown> = {};
  for (const key of CARD_FEATURE_KEYS) {
    const value = features[key];
    const face = CARD_FEATURES[key].face as ((value: unknown) => unknown) | undefined;
    if (value !== undefined && face) {
      const result = face(value);
      if (result !== null && result !== undefined) faces[key] = result;
    }
  }
  return faces as CardFaces;
}

/**
 * Combines a save with what others stored since the editor loaded `base`; null means the card doesn't have the
 * feature. The result still has to pass the feature's schema: two valid values can add up to one over a limit.
 */
export function mergeCardFeature(
  feature: CardFeatureKey,
  base: unknown,
  mine: unknown,
  theirs: unknown,
): { conflict: true } | { conflict: false; value: unknown } {
  const concurrency = (CARD_FEATURES[feature] as { concurrency?: CardFeatureConcurrency }).concurrency ?? "merge";
  if (concurrency === "replace") return { conflict: false, value: mine };
  if (concurrency === "ask") {
    const untouched = sameValue(theirs, base) || sameValue(theirs, mine);
    return untouched ? { conflict: false, value: mine } : { conflict: true };
  }
  const value = mergeChanges(base, mine, theirs) ?? null;
  const empty = value !== null && typeof value === "object" && Object.keys(value).length === 0;
  return { conflict: false, value: empty ? null : value };
}

/**
 * Sets one feature on one card; a null value removes it. The value is checked against that feature's schema.
 * `base` is what the editor saw before the change (null for nothing); with it, others' changes since then are
 * kept, or reported as a conflict. Without it the value simply replaces what's stored.
 */
export const setCardFeatureInput = z
  .object({ id: objectId, feature: z.enum(CARD_FEATURE_KEYS), value: z.unknown(), base: z.unknown() })
  .transform((input, ctx) => {
    if (input.value === null) return { ...input, value: null };
    const parsed = CARD_FEATURES[input.feature].schema.safeParse(input.value);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) ctx.addIssue({ ...issue, path: ["value", ...issue.path] });
      return z.NEVER;
    }
    return { ...input, value: parsed.data as unknown };
  });
export type SetCardFeatureInput = z.input<typeof setCardFeatureInput>;

export { defineCardFeature, LOCAL_ID_PATTERN, type CardFeatureConcurrency, type CardFeatureDefinition } from "./define.js";
export { DESCRIPTION_MAX_LENGTH } from "./description.js";
export { CHECKLIST_ITEM_MAX_LENGTH, CHECKLIST_MAX_ITEMS, CHECKLIST_NAME_MAX_LENGTH, MAX_CHECKLISTS } from "./checklist.js";
export { CARD_COVER_STYLES, type CardCoverStyle } from "./cover.js";
export { LABEL_COLORS, LABEL_NAME_MAX_LENGTH, MAX_LABELS_PER_BOARD, type LabelColor } from "./labels.js";
export {
  CUSTOM_FIELD_NAME_MAX_LENGTH,
  CUSTOM_FIELD_TEXT_MAX_LENGTH,
  CUSTOM_FIELD_TYPES,
  MAX_CUSTOM_FIELD_OPTIONS,
  MAX_CUSTOM_FIELDS,
  type CustomFieldDefinition,
  type CustomFieldType,
} from "./custom-fields.js";
export { MAX_ASSIGNEES } from "./assignees.js";
export { CARD_LINK_TYPES, MAX_CARD_LINKS, type CardLinkType } from "./links.js";
