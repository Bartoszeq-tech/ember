import { z } from "zod";
import { defineCardFeature } from "./define.js";
import { labelColor } from "./labels.js";

// "band" is a strip of colour across the top of the card; "full" colours the whole card and shows only its title
export const CARD_COVER_STYLES = ["band", "full"] as const;
export type CardCoverStyle = (typeof CARD_COVER_STYLES)[number];

// A colour for the card itself, picked the same way as the colour of a label
export const cover = defineCardFeature({
  schema: z.object({ color: labelColor, style: z.enum(CARD_COVER_STYLES) }),
  face: (value) => value,
  concurrency: "replace",
});
