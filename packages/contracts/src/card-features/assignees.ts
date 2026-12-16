import { z } from "zod";
import { defineCardFeature } from "./define.js";

export const MAX_ASSIGNEES = 20;

// Who is working on the card: user ids of board members. People who leave the board are not shown
export const assignees = defineCardFeature({
  schema: z.array(z.string().min(1).max(64)).max(MAX_ASSIGNEES),
  face: (ids) => (ids.length ? ids : null),
});
