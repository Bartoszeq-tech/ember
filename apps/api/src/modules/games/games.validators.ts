import { z } from "zod";
import { getGameModule } from "./games.registry.js";

export const gameId = z
  .string()
  .refine((id) => getGameModule(id) !== undefined, (id) => ({ message: `Unknown game "${id}"` }));
