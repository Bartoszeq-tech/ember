import { z } from "zod";
import { defineCardFeature } from "./define.js";
import { LABEL_COLORS } from "./labels.js";

// "band" is a strip of colour across the top of the card; "full" colours the whole card and shows only its title
export const CARD_COVER_STYLES = ["band", "full"] as const;
export type CardCoverStyle = (typeof CARD_COVER_STYLES)[number];

// A colour for the card itself, picked from the label colours so the board stays one palette
export const cover = defineCardFeature({
  schema: z.object({ color: z.enum(LABEL_COLORS), style: z.enum(CARD_COVER_STYLES) }),
  face: (value) => value,
  concurrency: "replace",
});
