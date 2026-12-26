import { z } from "zod";
import { colorFrom, type CustomColor } from "../colors.js";
import { defineCardFeature, LOCAL_ID_PATTERN } from "./define.js";

export const LABEL_COLORS = ["green", "yellow", "orange", "red", "purple", "blue", "sky", "lime", "pink", "slate"] as const;
export type LabelColor = (typeof LABEL_COLORS)[number] | CustomColor;
export const labelColor = colorFrom(LABEL_COLORS);
export const LABEL_NAME_MAX_LENGTH = 50;
export const MAX_LABELS_PER_BOARD = 100;

const labelId = z.string().regex(LOCAL_ID_PATTERN);

// Coloured tags. The board defines its labels (a name is optional, the colour alone can mean something);
// cards pick some of them by id. Ids of deleted labels are simply not shown
export const labels = defineCardFeature({
  schema: z.array(labelId).max(30),
  face: (ids) => (ids.length ? ids : null),
  settings: {
    schema: z.object({
      labels: z
        .array(z.object({ id: labelId, name: z.string().trim().max(LABEL_NAME_MAX_LENGTH), color: labelColor }))
        .max(MAX_LABELS_PER_BOARD),
    }),
    default: { labels: [] },
  },
});
