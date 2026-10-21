import { z } from "zod";
import { getGameModule } from "../games/registry.js";
import { getPermission } from "../rbac/permissions.js";

export const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

export const permissionKey = z
  .string()
  .refine((key) => getPermission(key) !== undefined, (key) => ({ message: `Unknown permission "${key}"` }));

export const gameId = z
  .string()
  .refine((id) => getGameModule(id) !== undefined, (id) => ({ message: `Unknown game "${id}"` }));
