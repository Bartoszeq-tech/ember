import { initTRPC } from "@trpc/server";
import type { Context } from "./context.js";

export type Meta = {
  audit?: false;
};

export const t = initTRPC.context<Context>().meta<Meta>().create();

export const router = t.router;
