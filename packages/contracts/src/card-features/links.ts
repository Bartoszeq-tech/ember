import { z } from "zod";
import { objectId } from "../common.js";
import { defineCardFeature } from "./define.js";

/**
 * Links from this card to others on the same board, seen from this card:
 * "relates" (related to), "blocks" (the other card waits for this one), "depends" (this one waits for the other).
 * The other card shows the reverse ("blocked by", "required by"); see `incomingLinks` on a card.
 */
export const CARD_LINK_TYPES = ["relates", "blocks", "depends"] as const;
export type CardLinkType = (typeof CARD_LINK_TYPES)[number];
export const MAX_CARD_LINKS = 50;

export const links = defineCardFeature({
  schema: z.array(z.object({ cardId: objectId, type: z.enum(CARD_LINK_TYPES) })).max(MAX_CARD_LINKS),
  face: (value) => (value.length ? value : null),
});
