import { z } from "zod";
import { defineCardFeature, LOCAL_ID_PATTERN } from "./define.js";
import { LABEL_COLORS } from "./labels.js";

export const CUSTOM_FIELD_TYPES = ["text", "number", "select", "checkbox", "date"] as const;
export type CustomFieldType = (typeof CUSTOM_FIELD_TYPES)[number];
export const CUSTOM_FIELD_NAME_MAX_LENGTH = 50;
export const CUSTOM_FIELD_TEXT_MAX_LENGTH = 1000;
export const MAX_CUSTOM_FIELDS = 30;
export const MAX_CUSTOM_FIELD_OPTIONS = 50;

const localId = z.string().regex(LOCAL_ID_PATTERN);

export const customFieldDefinition = z.object({
  id: localId,
  name: z.string().trim().min(1, "Name is required").max(CUSTOM_FIELD_NAME_MAX_LENGTH),
  type: z.enum(CUSTOM_FIELD_TYPES),
  // Choices of a "select" field; ignored by the other types
  options: z
    .array(z.object({ id: localId, name: z.string().trim().min(1).max(CUSTOM_FIELD_NAME_MAX_LENGTH), color: z.enum(LABEL_COLORS) }))
    .max(MAX_CUSTOM_FIELD_OPTIONS),
  // Whether a "date" field also takes a time; times saved while it was on are kept when it's turned off
  includeTime: z.boolean().optional(),
  // Whether the value shows on the card's front, not only in its window and the table
  showOnCard: z.boolean(),
});
export type CustomFieldDefinition = z.infer<typeof customFieldDefinition>;

/**
 * Board-defined fields (text, number, dropdown, checkbox, date), e.g. an asset's path, its pipeline stage or a bug's
 * severity. Cards store values by field id: text, a number, an option id, true/false,
 * or a date as "YYYY-MM-DD" with an optional "THH:MM". Values of deleted
 * fields, or of the wrong type, are skipped when shown.
 */
export const customFields = defineCardFeature({
  schema: z.record(localId, z.union([z.string().max(CUSTOM_FIELD_TEXT_MAX_LENGTH), z.number().finite(), z.boolean()])),
  face: (values) => (Object.keys(values).length ? values : null),
  settings: {
    schema: z.object({ fields: z.array(customFieldDefinition).max(MAX_CUSTOM_FIELDS) }),
    default: { fields: [] },
  },
});
