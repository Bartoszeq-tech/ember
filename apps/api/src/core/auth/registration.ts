import type { GenericEndpointContext, User, Where } from "better-auth";
import { APIError } from "better-auth/api";
import { USERNAME_MAX_LENGTH, USERNAME_MIN_LENGTH } from "@ember/contracts";
import { BoardMemberModel, BoardModel, InvitationModel, RoleAssignmentModel, RoleModel, type Invitation } from "@ember/db";
import { audit, targets, userActor } from "../audit/index.js";

type NewUser = User & Record<string, unknown>;
type UserLookup = { findOne: (query: { model: string; where: Where[] }) => Promise<unknown> };
type CreatedUser = User & { username?: string | null; displayUsername?: string | null };

export const activeFilter = () => ({ status: "pending", expiresAt: { $gt: new Date() } });

export const isOAuthCallback = (context: GenericEndpointContext | null): context is GenericEndpointContext =>
  !!context?.path?.startsWith("/callback/");

export const callbackProvider = (context: { params?: unknown }) =>
  String((context.params as { id?: string } | undefined)?.id ?? "oauth");

// better-auth puts the message in the redirect as `?error=`, and the sign-in page explains it
const refuse = (code: string) => new APIError("FORBIDDEN", { message: code });

export async function isUsernameTaken(
  adapter: UserLookup,
  username: string,
  exceptInvitationId?: unknown,
) {
  const [user, invitation] = await Promise.all([
    adapter.findOne({ model: "user", where: [{ field: "username", value: username }] }),
    InvitationModel.exists({ ...activeFilter(), username, _id: { $ne: exceptInvitationId } }),
  ]);
  return !!user || !!invitation;
}

async function suggestUsername(adapter: UserLookup, email: string) {
  const cleaned = email.split("@")[0]!.toLowerCase().replace(/[^a-z0-9_.]+/g, "").slice(0, USERNAME_MAX_LENGTH - 6);
  const base = cleaned.length >= USERNAME_MIN_LENGTH ? cleaned : `user${cleaned}`;
  if (!(await isUsernameTaken(adapter, base))) {
    return base;
  }
  for (;;) {
    const candidate = `${base}${Math.floor(1000 + Math.random() * 99_000)}`;
    if (!(await isUsernameTaken(adapter, candidate))) {
      return candidate;
    }
  }
}

/**
 * Decides whether someone signing in with a provider for the first time gets an account: only with an invitation
 * for their email. A verified email proves the same thing as opening the emailed link.
 */
export async function admitOAuthUser(user: NewUser, context: GenericEndpointContext) {
  if (!user.emailVerified) {
    throw refuse("email_not_verified");
  }
  const { adapter } = context.context;
  const email = user.email.toLowerCase();
  const invitation = await InvitationModel.findOne({ ...activeFilter(), email }).lean();
  if (!invitation) {
    throw refuse("signup_disabled");
  }

  const free = !(await isUsernameTaken(adapter, invitation.username, invitation._id));
  const username = free ? invitation.username : await suggestUsername(adapter, email);
  return {
    data: {
      ...user,
      // Provider pictures aren't one of the avatar sources, so the account starts with initials like any other
      image: null,
      name: invitation.name,
      username,
      displayUsername: free ? invitation.displayUsername : username,
      locale: invitation.locale,
    },
  };
}

/**
 * Gives a new user the roles and boards their invitation came with. Ones deleted since it was sent are skipped.
 * Returns the boards they joined, for the activity log.
 */
export async function grantInvitedAccess(userId: string, invitation: Pick<Invitation, "roles" | "boards" | "invitedBy">) {
  const invited = invitation.boards ?? [];
  const [roleIds, boards] = await Promise.all([
    RoleModel.distinct("_id", { _id: { $in: invitation.roles } }),
    BoardModel.find({ _id: { $in: invited.map((entry) => entry.board) } }, "name").lean(),
  ]);
  await RoleAssignmentModel.insertMany(roleIds.map((role) => ({ userId, role })));

  const roles = new Map(invited.map((entry) => [String(entry.board), entry.role]));
  await BoardMemberModel.insertMany(
    boards.map((board) => ({ board: board._id, userId, role: roles.get(String(board._id)), addedBy: invitation.invitedBy })),
  );
  return boards.map((board) => targets.board(board));
}

export async function welcomeOAuthUser(user: CreatedUser, context: GenericEndpointContext) {
  // Claimed only now, so a failed sign-up doesn't use up the invitation
  const invitation = await InvitationModel.findOneAndUpdate(
    { ...activeFilter(), email: user.email },
    { $set: { status: "accepted", acceptedAt: new Date(), acceptedUserId: user.id } },
  ).lean();
  if (!invitation) {
    return;
  }
  const boards = await grantInvitedAccess(user.id, invitation);
  await audit("invitation.accepted", {
    actor: userActor(user),
    target: targets.invitation(invitation),
    meta: { user: targets.user(user), method: callbackProvider(context), ...(boards.length && { boards }) },
  });
}
