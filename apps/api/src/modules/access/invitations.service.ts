import { createHash, randomBytes } from "node:crypto";
import type { AcceptInvitationInput, CreateInvitationInput } from "@ember/contracts";
import { BoardMemberModel, BoardModel, InvitationModel, RoleAssignmentModel, RoleModel, withTransaction } from "@ember/db";
import { audit, currentLog, targets, userActor } from "../../core/audit/index.js";
import { auth } from "../../core/auth/index.js";
import { activeFilter, grantInvitedAccess, isUsernameTaken } from "../../core/auth/registration.js";
import { getAccessSettings, passwordAllowed } from "../../core/auth/settings.js";
import { env } from "../../core/config/env.js";
import { sendEmail } from "../../core/email/index.js";
import { ConflictError, InvalidOperationError, NotFoundError } from "../../core/errors.js";
import { toInvitationDto, type PopulatedInvitation } from "./invitations.mappers.js";

const EXPIRES_IN_DAYS = 7;
const RESEND_COOLDOWN_MS = 60 * 1000;

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function issueToken() {
  const token = randomBytes(32).toString("base64url");
  return {
    url: invitationUrl(token),
    fields: {
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + EXPIRES_IN_DAYS * 24 * 60 * 60 * 1000),
    },
  };
}

function invitationUrl(token: string) {
  const url = new URL("/auth/invite", env.CORS_ORIGIN);
  url.searchParams.set("token", token);
  return url.toString();
}

export async function assertUsernameFree(username: string, exceptInvitationId?: unknown) {
  const ctx = await auth.$context;
  if (await isUsernameTaken(ctx.adapter, username, exceptInvitationId)) {
    throw new ConflictError("This username is already taken");
  }
}

async function findInviterName(userId: string) {
  const ctx = await auth.$context;
  const user = await ctx.internalAdapter.findUserById(userId);
  return user?.name ?? "An administrator";
}

async function sendInvitation(email: string, url: string, inviterId: string) {
  try {
    await sendEmail({
      to: email,
      template: "invitation",
      props: { inviterName: await findInviterName(inviterId), url, expiresInDays: EXPIRES_IN_DAYS },
    });
    return true;
  } catch (error) {
    currentLog().error({ err: error }, "Could not send an invitation email");
    return false;
  }
}

async function findPendingInvitation(id: string) {
  const invitation = await InvitationModel.findOne({ _id: id, status: "pending" });
  if (!invitation) {
    throw new NotFoundError("Invitation");
  }
  return invitation;
}

export async function listInvitations() {
  const invitations = await InvitationModel.find({ status: "pending" })
    .sort({ createdAt: -1 })
    .populate("roles", "name color")
    .lean<PopulatedInvitation[]>();

  const inviterIds = [...new Set(invitations.map((invitation) => invitation.invitedBy))];
  const inviterNames = new Map(
    await Promise.all(inviterIds.map(async (id) => [id, await findInviterName(id)] as const)),
  );

  return invitations.map((invitation) => toInvitationDto(invitation, inviterNames.get(invitation.invitedBy)!));
}

export async function createInvitation({ sendEmail: shouldEmail, ...input }: CreateInvitationInput, inviterId: string) {
  const ctx = await auth.$context;
  const username = input.username.toLowerCase();

  const [existingUser, pendingInvitation] = await Promise.all([
    ctx.internalAdapter.findUserByEmail(input.email),
    InvitationModel.exists({ ...activeFilter(), email: input.email }),
  ]);
  if (existingUser) {
    throw new ConflictError("A user with this email already exists");
  }
  if (pendingInvitation) {
    throw new ConflictError("This email already has a pending invitation");
  }
  await assertUsernameFree(username);

  const roleIds = [...new Set(input.roleIds)];
  const roleDocs = await RoleModel.find({ _id: { $in: roleIds } }, "name").lean();
  if (roleDocs.length !== roleIds.length) {
    throw new NotFoundError("Role");
  }
  const roleNames = new Map(roleDocs.map((role) => [String(role._id), role.name]));

  const boards = await BoardModel.find({ _id: { $in: input.boards.map((entry) => entry.boardId) } }, "name").lean();

  const { url, fields } = issueToken();
  const invitation = await withTransaction(async () => {
    const created = await new InvitationModel({
      ...fields,
      email: input.email,
      username,
      displayUsername: input.username,
      name: input.name,
      locale: input.locale,
      roles: roleIds,
      boards: input.boards.map(({ boardId, role }) => ({ board: boardId, role })),
      invitedBy: inviterId,
    }).save();
    await audit("invitation.created", {
      target: targets.invitation(created),
      meta: {
        name: input.name,
        roles: roleIds.map((id) => ({ type: "role", id, label: roleNames.get(id) ?? null })),
        ...(boards.length && { boards: boards.map((board) => targets.board(board)) }),
        emailRequested: shouldEmail,
      },
    });
    return created;
  });

  const emailSent = shouldEmail && (await sendInvitation(invitation.email, url, inviterId));
  if (emailSent) {
    await invitation.updateOne({ $set: { lastSentAt: new Date() }, $inc: { sendCount: 1 } });
  }

  return { id: String(invitation._id), url, emailSent };
}

// Issues a fresh link, so any link sent or copied before stops working
async function reissue(id: string) {
  const invitation = await findPendingInvitation(id);
  const { url, fields } = issueToken();
  invitation.set(fields);
  await invitation.save();
  return { invitation, url };
}

export async function resendInvitation(id: string, inviterId: string) {
  const pending = await findPendingInvitation(id);
  if (pending.lastSentAt && Date.now() - pending.lastSentAt.getTime() < RESEND_COOLDOWN_MS) {
    throw new InvalidOperationError("The invitation was just sent. Wait a minute before sending it again");
  }

  const { invitation, url } = await reissue(id);
  if (!(await sendInvitation(invitation.email, url, inviterId))) {
    throw new Error("Could not send the invitation email");
  }
  await invitation.updateOne({ $set: { lastSentAt: new Date() }, $inc: { sendCount: 1 } });
  await audit("invitation.resent", { target: targets.invitation(invitation) });
}

export async function createInvitationLink(id: string) {
  const { invitation, url } = await reissue(id);
  await audit("invitation.link_created", { target: targets.invitation(invitation) });
  return { url };
}

export async function revokeInvitation(id: string) {
  await withTransaction(async () => {
    const invitation = await InvitationModel.findOneAndUpdate(
      { _id: id, status: "pending" },
      { $set: { status: "revoked" } },
    ).lean();
    if (!invitation) {
      throw new NotFoundError("Invitation");
    }
    await audit("invitation.revoked", { target: targets.invitation(invitation) });
  });
}

async function findInvitationByToken(token: string) {
  const invitation = await InvitationModel.findOne({ tokenHash: hashToken(token), status: "pending" });
  if (!invitation) {
    throw new InvalidOperationError("This invitation link is invalid or has already been used");
  }
  if (invitation.expiresAt <= new Date()) {
    throw new InvalidOperationError("This invitation has expired. Ask an administrator to send a new one");
  }
  return invitation;
}

export async function previewInvitation(token: string) {
  const invitation = await findInvitationByToken(token);
  return {
    email: invitation.email,
    username: invitation.displayUsername,
    name: invitation.name,
    locale: invitation.locale,
    invitedBy: await findInviterName(invitation.invitedBy),
    expiresAt: invitation.expiresAt.toISOString(),
  };
}

export async function acceptInvitation({ token, password, ...profile }: AcceptInvitationInput) {
  if (!passwordAllowed(await getAccessSettings())) {
    throw new InvalidOperationError("Passwords are turned off. Join with one of the sign-in providers instead");
  }
  const ctx = await auth.$context;
  const pending = await findInvitationByToken(token);
  await assertUsernameFree(pending.username, pending._id);
  if (await ctx.internalAdapter.findUserByEmail(pending.email)) {
    throw new ConflictError("A user with this email already exists");
  }

  // Claimed atomically so a double submit can't create two accounts from one link
  const invitation = await InvitationModel.findOneAndUpdate(
    { _id: pending._id, ...activeFilter() },
    { $set: { status: "accepted", acceptedAt: new Date() } },
    { new: true },
  );
  if (!invitation) {
    throw new InvalidOperationError("This invitation link is invalid or has already been used");
  }

  let userId: string | null = null;
  try {
    const user = await ctx.internalAdapter.createUser({
      email: invitation.email,
      name: profile.name,
      emailVerified: true,
      username: invitation.username,
      displayUsername: invitation.displayUsername,
      locale: invitation.locale,
    });
    userId = user.id;
    await ctx.internalAdapter.linkAccount({
      userId: user.id,
      providerId: "credential",
      accountId: user.id,
      password: await ctx.password.hash(password),
    });

    const boards = await grantInvitedAccess(user.id, invitation);

    await invitation.updateOne({ $set: { acceptedUserId: user.id } });
    await audit("invitation.accepted", {
      actor: userActor({ id: user.id, name: user.name, displayUsername: invitation.displayUsername }),
      target: targets.invitation(invitation),
      meta: { user: targets.user(user), ...(boards.length && { boards }) },
    });
    return { email: invitation.email, locale: invitation.locale };
  } catch (error) {
    if (userId) {
      await Promise.all([
        ctx.internalAdapter.deleteUser(userId),
        RoleAssignmentModel.deleteMany({ userId }),
        BoardMemberModel.deleteMany({ userId }),
      ]);
    }
    await invitation.updateOne({ $set: { status: "pending", acceptedAt: null } });
    throw error;
  }
}
