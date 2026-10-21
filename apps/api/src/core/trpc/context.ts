import type { CreateFastifyContextOptions } from "@trpc/server/adapters/fastify";
import { fromNodeHeaders } from "better-auth/node";
import { auth } from "../auth/index.js";

export type Context = {
  session: Awaited<ReturnType<typeof auth.api.getSession>>;
};

export async function createContext({
  req,
}: CreateFastifyContextOptions): Promise<Context> {
  const session = await auth.api.getSession({
    headers: fromNodeHeaders(req.headers),
  });

  return { session };
}
