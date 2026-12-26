import { z } from "zod";
import { objectId } from "../common.js";
import { defineCardFeature } from "./define.js";

/**
 * Links from this card to others on the same board, seen from this card:
 * "relates" (related to), "blocks" (the other card waits for this one), "depends" (this one waits for the other).
 * A link is stored once, on the card it was made from. The other card shows the reverse ("blocked by",
 * "required by") unless the link is `oneWay`, so the two sides can't disagree.
 */
export const CARD_LINK_TYPES = ["relates", "blocks", "depends"] as const;
export type CardLinkType = (typeof CARD_LINK_TYPES)[number];
export const MAX_CARD_LINKS = 50;

export const links = defineCardFeature({
  schema: z.array(z.object({ cardId: objectId, type: z.enum(CARD_LINK_TYPES), oneWay: z.literal(true).optional() })).max(MAX_CARD_LINKS),
  // The whole value: the board works out both sides of every link from it
  face: (value) => (value.length ? value : null),
});
