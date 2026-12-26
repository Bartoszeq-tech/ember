import { z } from "zod";
import { defineCardFeature } from "./define.js";

// A calendar day (YYYY-MM-DD) with an optional time (24-hour HH:MM). Neither carries a timezone, so everyone sees
// the same day and time wherever they are. Without a time the card is due by the end of the day. Whether the work is finished is the
// card's own `done`, shared by every feature
export const dueDate = defineCardFeature({
  schema: z.object({
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a date like 2027-01-31"),
    time: z
      .string()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use a 24-hour time like 17:30")
      .optional(),
  }),
  face: (value) => value,
  concurrency: "replace",
});
