import { z } from "zod";

export const objectIdPattern = /^[a-f\d]{24}$/i;

export const objectId = z.string().regex(objectIdPattern, "Invalid id");

export const hexColor = z.string().regex(/^#[\da-f]{6}$/i, "Use a hex color like #7c3aed").transform((value) => value.toLowerCase());
