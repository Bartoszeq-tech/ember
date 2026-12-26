import {
  DEFAULT_GITLAB_URL,
  OAUTH_PROVIDERS,
  type OAuthProvider,
  type SaveOAuthProviderInput,
  type UpdateAccessSettingsInput,
} from "@ember/contracts";
import { INSTANCE_SETTINGS_ID, InstanceSettingsModel, withTransaction } from "@ember/db";
import { audit, auditNoop, diff } from "../../core/audit/index.js";
import { auth } from "../../core/auth/index.js";
import {
  clearAccessSettingsCache,
  encryptSecret,
  getAccessSettings,
  isUsable,
  loadAccessSettings,
  passwordAllowed,
  usableProviders,
  type AccessSettings,
} from "../../core/auth/settings.js";
import { env } from "../../core/config/env.js";
import { mongoClient } from "../../core/db/client.js";
import { InvalidOperationError, NotFoundError } from "../../core/errors.js";

// better-auth's own collection of the ways each user can sign in
const accounts = () => mongoClient.db().collection("account");

function callbackUrl(provider: OAuthProvider) {
  return new URL(`/api/auth/callback/${provider}`, env.BETTER_AUTH_URL ?? env.CORS_ORIGIN).toString();
}

// Shown before anyone signs in, so it only says what the sign-in page needs
export async function getSignInOptions() {
  const settings = await getAccessSettings();
  return {
    password: passwordAllowed(settings),
    providers: usableProviders(settings).map((provider) => provider.id),
  };
}

export async function getAccess() {
  const { providers, ...settings } = await loadAccessSettings();
  const usable = providers.filter(isUsable).map((provider) => provider.id);
  const ctx = await auth.$context;
  const [linked, totalUsers, connectedUsers] = await Promise.all([
    accounts()
      .aggregate<{ _id: string; count: number }>([{ $group: { _id: "$providerId", count: { $sum: 1 } } }])
      .toArray(),
    ctx.adapter.count({ model: "user" }),
    accounts().distinct("userId", { providerId: { $in: usable } }),
  ]);
  const linkedCounts = new Map(linked.map((entry) => [entry._id, entry.count]));

  return {
    ...settings,
    passwordForced: env.FORCE_PASSWORD_SIGN_IN,
    // People who can only sign in with a password today
    unconnectedUsers: Math.max(0, totalUsers - connectedUsers.length),
    providers: OAUTH_PROVIDERS.map((id) => {
      const provider = providers.find((candidate) => candidate.id === id);
      return {
        id,
        callbackUrl: callbackUrl(id),
        connectedUsers: linkedCounts.get(id) ?? 0,
        config: provider
          ? {
              enabled: provider.enabled,
              clientId: provider.clientId,
              secretReadable: provider.clientSecret !== null,
              tenantId: provider.tenantId,
              url: provider.url,
            }
          : null,
      };
    }),
  };
}

// Without passwords, whoever changes the settings has to be able to sign in with what's left
async function assertCanStillSignIn(next: Pick<AccessSettings, "passwordSignIn" | "providers">, actorId: string) {
  // Not passwordAllowed: FORCE_PASSWORD_SIGN_IN is temporary, and the settings have to work once it's gone
  if (next.passwordSignIn) {
    return;
  }
  const usable = new Set<string>(usableProviders(next).map((provider) => provider.id));
  if (usable.size === 0) {
    throw new InvalidOperationError("Nobody could sign in. Keep password sign-in or at least one provider on");
  }
  const ctx = await auth.$context;
  const own = await ctx.internalAdapter.findAccounts(actorId);
  if (!own.some((account) => usable.has(account.providerId))) {
    throw new InvalidOperationError(
      "You would lock yourself out. Connect your own account to one of the enabled providers first, under Account → Security",
    );
  }
}

async function save(change: Record<string, unknown>) {
  await InstanceSettingsModel.updateOne(
    { _id: INSTANCE_SETTINGS_ID },
    { $set: Object.fromEntries(Object.entries(change).map(([key, value]) => [`access.${key}`, value])) },
    { upsert: true },
  );
}

export async function updateAccessSettings(input: UpdateAccessSettingsInput, actorId: string) {
  await withTransaction(async () => {
    const current = await loadAccessSettings();
    const changes = diff(current, input, ["passwordSignIn", "linkByEmail"]);
    if (changes.length === 0) {
      auditNoop();
      return;
    }
    if (input.passwordSignIn === false) {
      await assertCanStillSignIn({ ...current, ...input }, actorId);
    }
    await save(input);
    await audit("instance.access_updated", { changes });
  });
  clearAccessSettingsCache();
}

export async function saveOAuthProvider(input: SaveOAuthProviderInput, actorId: string) {
  await withTransaction(async (session) => {
    const current = await loadAccessSettings();
    const existing = current.providers.find((provider) => provider.id === input.provider);
    const clientSecret = input.clientSecret ?? existing?.clientSecret;
    if (!clientSecret) {
      throw new InvalidOperationError("Enter the client secret");
    }

    const saved = {
      id: input.provider,
      enabled: input.enabled,
      clientId: input.clientId,
      clientSecret,
      tenantId: input.provider === "microsoft" ? input.tenantId! : null,
      url: input.provider === "gitlab" && input.url && input.url !== DEFAULT_GITLAB_URL ? input.url : null,
    };
    const providers = OAUTH_PROVIDERS.flatMap((id) =>
      id === saved.id ? [saved] : current.providers.filter((provider) => provider.id === id),
    );

    // GitLab numbers its users, so the same number on another server is someone else
    const serverChanged = !!existing && existing.url !== saved.url;
    await assertCanStillSignIn(
      { ...current, providers: serverChanged ? providers.filter((provider) => provider.id !== saved.id) : providers },
      actorId,
    );
    const disconnected = serverChanged
      ? (await accounts().deleteMany({ providerId: saved.id }, { session })).deletedCount
      : 0;

    const secretReplaced = !!existing && existing.clientSecret !== clientSecret;
    const changes = diff(existing ?? { enabled: false, clientId: null, tenantId: null, url: null }, saved, [
      "enabled",
      "clientId",
      "tenantId",
      "url",
    ]);
    if (existing && changes.length === 0 && !secretReplaced) {
      auditNoop();
      return;
    }

    await writeProviders(saved.id, { ...saved, clientSecret: await encryptSecret(clientSecret) });
    await audit("instance.oauth_provider_saved", {
      changes,
      meta: {
        provider: saved.id,
        ...(secretReplaced && { secretReplaced }),
        ...(disconnected > 0 && { accountsDisconnected: disconnected }),
      },
    });
  });
  clearAccessSettingsCache();
}

export async function removeOAuthProvider(id: OAuthProvider, actorId: string) {
  await withTransaction(async (session) => {
    const current = await loadAccessSettings();
    if (!current.providers.some((provider) => provider.id === id)) {
      throw new NotFoundError("Provider");
    }
    await assertCanStillSignIn(
      { ...current, providers: current.providers.filter((provider) => provider.id !== id) },
      actorId,
    );
    const { deletedCount } = await accounts().deleteMany({ providerId: id }, { session });
    await writeProviders(id, null);
    await audit("instance.oauth_provider_removed", {
      meta: { provider: id, ...(deletedCount > 0 && { accountsDisconnected: deletedCount }) },
    });
  });
  clearAccessSettingsCache();
}

// Works on the stored values, so other providers' encrypted secrets are left exactly as they are
async function writeProviders(id: OAuthProvider, provider: Record<string, unknown> | null) {
  const doc = await InstanceSettingsModel.findById(INSTANCE_SETTINGS_ID).lean();
  const others = (doc?.access?.providers ?? []).filter((candidate) => candidate.id !== id);
  await save({ providers: provider ? [...others, provider] : others });
}
