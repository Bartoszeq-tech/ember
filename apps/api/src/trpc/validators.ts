import { z } from "zod";
import { getPermission } from "../rbac/permissions.js";

export const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

export const permissionKey = z
  .string()
  .refine((key) => getPermission(key) !== undefined, (key) => ({ message: `Unknown permission "${key}"` }));
