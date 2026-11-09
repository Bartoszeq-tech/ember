import { z } from "zod";

export const setGameEnabledInput = z.object({
  gameId: z.string().min(1),
  enabled: z.boolean(),
});

export type SetGameEnabledInput = z.infer<typeof setGameEnabledInput>;
