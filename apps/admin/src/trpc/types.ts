import type { inferRouterInputs, inferRouterOutputs } from "@trpc/server";
import type { AppRouter } from "@anymatch/api/router";

export type RouterInputs = inferRouterInputs<AppRouter>;
export type RouterOutputs = inferRouterOutputs<AppRouter>;

export type Tournament = RouterOutputs["tournaments"]["byId"];
export type GameModule = RouterOutputs["games"]["list"][number];
