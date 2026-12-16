import { z } from "zod";
import { defineCardFeature } from "./define.js";

// A calendar day (YYYY-MM-DD), so it's the same day in every timezone. Whether the work is finished is the
// card's own `done`, shared by every feature
export const dueDate = defineCardFeature({
  schema: z.object({
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a date like 2027-01-31"),
  }),
  face: (value) => value,
});
