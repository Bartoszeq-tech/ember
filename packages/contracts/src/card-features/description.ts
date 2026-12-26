import { z } from "zod";
import { defineCardFeature } from "./define.js";

export const DESCRIPTION_MAX_LENGTH = 10_000;

// Longer free text about the card. The front only shows that there is one
export const description = defineCardFeature({
  schema: z.string().trim().min(1).max(DESCRIPTION_MAX_LENGTH, `Keep it under ${DESCRIPTION_MAX_LENGTH} characters`),
  face: () => true as const,
  concurrency: "ask",
});
