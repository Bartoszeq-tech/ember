import type { inferRouterInputs, inferRouterOutputs } from "@trpc/server";
import type { AppRouter } from "@ember/api/router";

export type RouterInputs = inferRouterInputs<AppRouter>;
export type RouterOutputs = inferRouterOutputs<AppRouter>;

export type BoardSummary = RouterOutputs["boards"]["list"][number];
export type OtherBoardSummary = RouterOutputs["boards"]["others"][number];
export type BoardDetail = RouterOutputs["boards"]["byId"];
export type BoardMemberDetail = BoardDetail["members"][number];
export type BoardContent = RouterOutputs["boards"]["content"];
export type SectionData = BoardContent["sections"][number];
export type ListData = SectionData["lists"][number];
export type CardData = ListData["cards"][number];
export type CardComment = RouterOutputs["comments"]["list"]["items"][number];
export type ArchivedCard = RouterOutputs["boards"]["archivedCards"][number];
export type Role = RouterOutputs["roles"]["list"][number];
export type PermissionGroup = RouterOutputs["roles"]["permissionGroups"][number];
export type UserDetail = RouterOutputs["users"]["byId"];
export type Invitation = RouterOutputs["invitations"]["list"][number];
