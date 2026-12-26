import {
  ADMIN_ROLE_KEY,
  type SuspendUserInput,
  type UpdateUserEmailInput,
  type UpdateUserProfileInput,
} from "@ember/contracts";
import { BoardMemberModel, CardReminderModel, InvitationModel, NotificationModel, ReminderSettingsModel, RoleAssignmentModel, RoleModel } from "@ember/db";
import { audit, auditNoop, diff, targets } from "../../core/audit/index.js";
import { auth } from "../../core/auth/index.js";
import { activeFilter } from "../../core/auth/registration.js";
import { getAccessSettings, passwordAllowed } from "../../core/auth/settings.js";
import { env } from "../../core/config/env.js";
import { ConflictError, InvalidOperationError, NotFoundError } from "../../core/errors.js";
import { deleteAvatarUpload, refreshAvatarAfterEmailChange } from "../me/avatar.service.js";
import { assertUsernameFree } from "./invitations.service.js";
import { toRoleAssignmentDtos, type PopulatedAssignment } from "./users.mappers.js";

type AuthUser = { id: string; name: string; email: string; emailVerified: boolean; image?: string | null; createdAt: Date };

type ExtraFields = {
  username?: string | null;
  displayUsername?: string | null;
  twoFactorEnabled?: boolean | null;
  suspended?: boolean | null;
  suspendedAt?: Date | string | null;
  suspendedReason?: string | null;
  avatarAsset?: string | null;
};

function toUserDto(authUser: AuthUser, assignments: PopulatedAssignment[]) {
  const user = authUser as AuthUser & ExtraFields;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    emailVerified: user.emailVerified,
    image: user.image ?? null,
    username: user.username ?? null,
    displayUsername: user.displayUsername ?? null,
    twoFactorEnabled: user.twoFactorEnabled ?? false,
    suspended: user.suspended
      ? {
          at: user.suspendedAt ? new Date(user.suspendedAt).toISOString() : null,
          reason: user.suspendedReason || null,
        }
      : null,
    createdAt: new Date(user.createdAt).toISOString(),
    roles: toRoleAssignmentDtos(assignments),
  };
}

function findAssignments(filter: { userId?: string } = {}) {
  return RoleAssignmentModel.find(filter)
    .sort({ createdAt: 1 })
    .populate("role", "name color")
    .lean<PopulatedAssignment[]>();
}

export async function listUsers() {
  const ctx = await auth.$context;
  const [users, assignments] = await Promise.all([
    ctx.internalAdapter.listUsers(undefined, undefined, { field: "createdAt", direction: "asc" }),
    findAssignments(),
  ]);

  return users.map((user) =>
    toUserDto(
      user,
      assignments.filter((assignment) => assignment.userId === user.id),
    ),
  );
}

export async function getUser(id: string) {
  const ctx = await auth.$context;
  const [user, assignments] = await Promise.all([
    ctx.internalAdapter.findUserById(id),
    findAssignments({ userId: id }),
  ]);
  if (!user) {
    throw new NotFoundError("User");
  }
  return toUserDto(user, assignments);
}

async function findUser(id: string) {
  const ctx = await auth.$context;
  const user = await ctx.internalAdapter.findUserById(id);
  if (!user) {
    throw new NotFoundError("User");
  }
  return user as typeof user & ExtraFields;
}

export async function updateUserProfile(id: string, input: UpdateUserProfileInput) {
  const ctx = await auth.$context;
  const user = await findUser(id);
  const username = input.username.toLowerCase();
  // better-auth's username hook can't tell this user apart from others here, so only send a changed username
  const usernameChanged = username !== user.username;
  if (usernameChanged) {
    await assertUsernameFree(username);
  }
  await ctx.internalAdapter.updateUser(id, {
    name: input.name,
    displayUsername: input.username,
    ...(usernameChanged && { username }),
  });

  const changes = diff(user, { name: input.name, displayUsername: input.username }, ["name", "displayUsername"]);
  if (changes.length) {
    await audit("user.profile_updated", { target: targets.user({ id, name: input.name }), changes });
  } else {
    auditNoop();
  }
}

export async function updateUserEmail(id: string, input: UpdateUserEmailInput) {
  const ctx = await auth.$context;
  const user = await findUser(id);
  if (input.email === user.email) {
    auditNoop();
    return;
  }
  const [existingUser, pendingInvitation] = await Promise.all([
    ctx.internalAdapter.findUserByEmail(input.email),
    InvitationModel.exists({ ...activeFilter(), email: input.email }),
  ]);
  if (existingUser) {
    throw new ConflictError("A user with this email already exists");
  }
  if (pendingInvitation) {
    throw new ConflictError("This email has a pending invitation");
  }
  // Set by an administrator, so there's no confirmation step to wait for
  await ctx.internalAdapter.updateUser(id, { email: input.email, emailVerified: true });
  await refreshAvatarAfterEmailChange(id);
  await audit("user.email_changed", {
    target: targets.user(user),
    changes: [{ field: "email", from: user.email, to: input.email }],
  });
}

export async function sendUserPasswordReset(id: string) {
  if (!passwordAllowed(await getAccessSettings())) {
    throw new InvalidOperationError("Signing in with a password is turned off in the instance's access settings");
  }
  const user = await findUser(id);
  await auth.api.requestPasswordReset({
    body: { email: user.email, redirectTo: new URL("/auth/reset-password", env.CORS_ORIGIN).toString() },
  });
  await audit("user.password_reset_sent", { target: targets.user(user) });
}

export async function disableUserTwoFactor(id: string) {
  const ctx = await auth.$context;
  const user = await findUser(id);
  if (!user.twoFactorEnabled) {
    throw new InvalidOperationError("Two-factor authentication is already off");
  }
  await ctx.internalAdapter.updateUser(id, { twoFactorEnabled: false });
  await ctx.adapter.deleteMany({ model: "twoFactor", where: [{ field: "userId", value: id }] });
  await audit("user.two_factor_disabled", { target: targets.user(user) });
}

async function endSessions(id: string) {
  const ctx = await auth.$context;
  const sessions = await ctx.internalAdapter.listSessions(id);
  if (sessions.length > 0) {
    await ctx.internalAdapter.deleteSessions(sessions.map((session) => session.token));
  }
  return sessions.length;
}

export async function revokeUserSessions(id: string) {
  const user = await findUser(id);
  const count = await endSessions(id);
  await audit("user.sessions_revoked", { target: targets.user(user), meta: { count } });
  return { count };
}

// Suspended admins can't sign in, so they don't count towards keeping the instance manageable
async function isLastActiveAdmin(userId: string) {
  const adminRole = await RoleModel.findOne({ key: ADMIN_ROLE_KEY }, "_id").lean();
  if (!adminRole) {
    return false;
  }
  const adminIds: string[] = await RoleAssignmentModel.distinct("userId", { role: adminRole._id });
  if (!adminIds.includes(userId)) {
    return false;
  }
  const ctx = await auth.$context;
  const others = await Promise.all(
    adminIds.filter((adminId) => adminId !== userId).map((adminId) => ctx.internalAdapter.findUserById(adminId)),
  );
  return !others.some((admin) => admin && !(admin as typeof admin & ExtraFields).suspended);
}

function assertNotSelf(id: string, actorId: string, message: string) {
  if (id === actorId) {
    throw new InvalidOperationError(message);
  }
}

export async function suspendUser(id: string, input: SuspendUserInput, actorId: string) {
  assertNotSelf(id, actorId, "You can't suspend your own account");
  const ctx = await auth.$context;
  const user = await findUser(id);
  if (user.suspended) {
    throw new InvalidOperationError("This user is already suspended");
  }
  if (await isLastActiveAdmin(id)) {
    throw new InvalidOperationError("Cannot suspend the last active administrator");
  }

  await ctx.internalAdapter.updateUser(id, {
    suspended: true,
    suspendedAt: new Date(),
    suspendedReason: input.reason || null,
  });
  const sessionsEnded = await endSessions(id);
  await audit("user.suspended", {
    target: targets.user(user),
    meta: { ...(input.reason && { reason: input.reason }), sessionsEnded },
  });
}

export async function unsuspendUser(id: string) {
  const ctx = await auth.$context;
  const user = await findUser(id);
  if (!user.suspended) {
    throw new InvalidOperationError("This user isn't suspended");
  }
  await ctx.internalAdapter.updateUser(id, { suspended: false, suspendedAt: null, suspendedReason: null });
  await audit("user.unsuspended", { target: targets.user(user) });
}

export async function deleteUser(id: string, actorId: string) {
  assertNotSelf(id, actorId, "You can't delete your own account");
  const ctx = await auth.$context;
  const user = await findUser(id);
  if (await isLastActiveAdmin(id)) {
    throw new InvalidOperationError("Cannot delete the last active administrator");
  }

  await ctx.adapter.deleteMany({ model: "twoFactor", where: [{ field: "userId", value: id }] });
  await ctx.internalAdapter.deleteUser(id);
  const [{ deletedCount }, boards] = await Promise.all([
    RoleAssignmentModel.deleteMany({ userId: id }),
    BoardMemberModel.deleteMany({ userId: id }),
    CardReminderModel.deleteMany({ userId: id }),
    ReminderSettingsModel.deleteOne({ userId: id }),
    NotificationModel.deleteMany({ userId: id }),
  ]);
  await deleteAvatarUpload(user);
  await audit("user.deleted", {
    target: targets.user(user),
    meta: {
      email: user.email,
      username: user.displayUsername ?? user.username ?? null,
      roleAssignmentsRemoved: deletedCount,
      boardMembershipsRemoved: boards.deletedCount,
    },
  });
}
