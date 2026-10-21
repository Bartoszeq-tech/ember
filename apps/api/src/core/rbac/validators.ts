import { z } from "zod";
import { getPermission } from "./permissions.js";

export const permissionKey = z
  .string()
  .refine((key) => getPermission(key) !== undefined, (key) => ({ message: `Unknown permission "${key}"` }));
