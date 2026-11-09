import {
  AssetModel,
  AuditEventModel,
  INSTANCE_SETTINGS_ID,
  InstanceSettingsModel,
  InvitationModel,
  RoleModel,
  TournamentModel,
  withTransaction,
} from "@anymatch/db";
import { audit, auditNoop } from "../../core/audit/index.js";
import { auth } from "../../core/auth/index.js";
import { env } from "../../core/config/env.js";
import { release } from "../../core/config/version.js";
import { InvalidOperationError, NotFoundError } from "../../core/errors.js";
import { getGame, listGames } from "../games/games.registry.js";

type Settings = { disabledGames: string[] };

// Short TTL so other API replicas pick up changes without a shared cache
const CACHE_TTL_MS = 30_000;
let cache: { value: Settings; expiresAt: number } | null = null;

export async function getInstanceSettings(): Promise<Settings> {
  if (cache && cache.expiresAt > Date.now()) {
    return cache.value;
  }
  const doc = await InstanceSettingsModel.findById(INSTANCE_SETTINGS_ID).lean();
  const value = { disabledGames: doc?.disabledGames ?? [] };
  cache = { value, expiresAt: Date.now() + CACHE_TTL_MS };
  return value;
}

export async function isGameEnabled(gameId: string) {
  const { disabledGames } = await getInstanceSettings();
  return !disabledGames.includes(gameId);
}

export async function listGameModules() {
  const [{ disabledGames }, counts] = await Promise.all([
    getInstanceSettings(),
    TournamentModel.aggregate<{ _id: string; count: number }>([{ $group: { _id: "$game", count: { $sum: 1 } } }]),
  ]);
  const tournaments = new Map(counts.map((entry) => [entry._id, entry.count]));
  return listGames().map((game) => ({
    id: game.id,
    name: game.name,
    icon: game.icon,
    enabled: !disabledGames.includes(game.id),
    tournaments: tournaments.get(game.id) ?? 0,
  }));
}

export async function setGameEnabled(gameId: string, enabled: boolean) {
  const game = getGame(gameId);
  if (!game) {
    throw new NotFoundError("Game");
  }

  await withTransaction(async () => {
    const current = await InstanceSettingsModel.findById(INSTANCE_SETTINGS_ID).lean();
    const disabled = new Set(current?.disabledGames ?? []);
    if (disabled.has(gameId) !== enabled) {
      auditNoop();
      return;
    }

    if (enabled) {
      disabled.delete(gameId);
    } else {
      const stillEnabled = listGames().filter((candidate) => !disabled.has(candidate.id) && candidate.id !== gameId);
      if (stillEnabled.length === 0) {
        throw new InvalidOperationError("At least one game has to stay enabled");
      }
      disabled.add(gameId);
    }

    await InstanceSettingsModel.updateOne(
      { _id: INSTANCE_SETTINGS_ID },
      { $set: { disabledGames: [...disabled] } },
      { upsert: true },
    );
    await audit(enabled ? "instance.game_enabled" : "instance.game_disabled", { meta: { game: game.id } });
  });

  cache = null;
}

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

// ObjectIds start with their creation time, so the _id index answers time ranges without a scan on "at"
const objectIdFromTime = (date: Date) =>
  Math.floor(date.getTime() / 1000).toString(16).padStart(8, "0") + "0".repeat(16);

export async function getInstanceOverview() {
  const ctx = await auth.$context;
  const now = new Date();
  const weekAgo = new Date(now.getTime() - WEEK_MS);

  const [
    tournaments,
    gameModules,
    users,
    suspendedUsers,
    twoFactorUsers,
    activeSessions,
    pendingInvitations,
    roles,
    activityLastWeek,
    uploads,
  ] = await Promise.all([
    TournamentModel.estimatedDocumentCount(),
    listGameModules(),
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
  ]);

  return {
    tournaments: { total: tournaments },
    games: { enabled: gameModules.filter((game) => game.enabled).length, total: gameModules.length },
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
      signInMethods: ["password", ...ctx.socialProviders.map((provider) => provider.id)],
    },
  };
}
