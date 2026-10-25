import type { inferRouterInputs, inferRouterOutputs } from "@trpc/server";
import type { AppRouter } from "@anymatch/api/router";

export type RouterInputs = inferRouterInputs<AppRouter>;
export type RouterOutputs = inferRouterOutputs<AppRouter>;

export type Tournament = RouterOutputs["tournaments"]["byId"];
export type GameModule = RouterOutputs["games"]["list"][number];
export type Role = RouterOutputs["roles"]["list"][number];
export type PermissionGroup = RouterOutputs["roles"]["permissionGroups"][number];
export type UserDetail = RouterOutputs["users"]["byId"];
export type Invitation = RouterOutputs["invitations"]["list"][number];
