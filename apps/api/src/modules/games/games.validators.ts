import { z } from "zod";
import { getGame } from "./games.registry.js";

export const gameId = z
  .string()
  .refine((id) => getGame(id) !== undefined, (id) => ({ message: `Unknown game "${id}"` }));
