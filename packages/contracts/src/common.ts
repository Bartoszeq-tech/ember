import { z } from "zod";

export const objectIdPattern = /^[a-f\d]{24}$/i;

export const objectId = z.string().regex(objectIdPattern, "Invalid id");
