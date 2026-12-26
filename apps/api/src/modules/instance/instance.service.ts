import { AssetModel, AuditEventModel, InvitationModel, RoleModel } from "@ember/db";
import { auth } from "../../core/auth/index.js";
import { getAccessSettings, passwordAllowed, usableProviders } from "../../core/auth/settings.js";
import { env } from "../../core/config/env.js";
import { release } from "../../core/config/version.js";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

// ObjectIds start with their creation time, so the _id index answers time ranges without a scan on "at"
const objectIdFromTime = (date: Date) =>
  Math.floor(date.getTime() / 1000).toString(16).padStart(8, "0") + "0".repeat(16);

export async function getInstanceOverview() {
  const ctx = await auth.$context;
  const now = new Date();
  const weekAgo = new Date(now.getTime() - WEEK_MS);

  const [
    users,
    suspendedUsers,
    twoFactorUsers,
    activeSessions,
    pendingInvitations,
    roles,
    activityLastWeek,
    uploads,
    access,
  ] = await Promise.all([
    ctx.adapter.count({ model: "user" }),
    ctx.adapter.count({ model: "user", where: [{ field: "suspended", value: true }] }),
    ctx.adapter.count({ model: "user", where: [{ field: "twoFactorEnabled", value: true }] }),
    ctx.adapter.count({ model: "session", where: [{ field: "expiresAt", operator: "gt", value: now }] }),
    InvitationModel.countDocuments({ status: "pending", expiresAt: { $gt: now } }),
    RoleModel.estimatedDocumentCount(),
    AuditEventModel.countDocuments({ _id: { $gte: objectIdFromTime(weekAgo) } }),
    AssetModel.aggregate<{ count: number; bytes: number }>([
      { $group: { _id: null, count: { $sum: 1 }, bytes: { $sum: "$size" } } },
    ]),
    getAccessSettings(),
  ]);

  return {
    users: { total: users, suspended: suspendedUsers, twoFactor: twoFactorUsers, activeSessions },
    invitations: { pending: pendingInvitations },
    roles: { total: roles },
    activity: { lastWeek: activityLastWeek },
    uploads: { count: uploads[0]?.count ?? 0, bytes: uploads[0]?.bytes ?? 0 },
    system: {
      version: release.version,
      commit: release.commit,
      environment: env.NODE_ENV,
      storageDriver: env.STORAGE_DRIVER,
      emailTransport: env.EMAIL_TRANSPORT,
      signInMethods: [
        ...(passwordAllowed(access) ? (["password"] as const) : []),
        ...usableProviders(access).map((provider) => provider.id),
      ],
    },
  };
}
