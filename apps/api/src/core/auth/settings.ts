import { DEFAULT_ACCESS_SETTINGS, type OAuthProvider } from "@ember/contracts";
import { INSTANCE_SETTINGS_ID, InstanceSettingsModel } from "@ember/db";
import { symmetricDecrypt, symmetricEncrypt } from "better-auth/crypto";
import { env } from "../config/env.js";
import { InvalidOperationError } from "../errors.js";

export type OAuthProviderSettings = {
  id: OAuthProvider;
  enabled: boolean;
  clientId: string;
  // Null when it can't be decrypted, which happens after BETTER_AUTH_SECRET changes
  clientSecret: string | null;
  tenantId: string | null;
  url: string | null;
};

export type AccessSettings = {
  passwordSignIn: boolean;
  linkByEmail: boolean;
  providers: OAuthProviderSettings[];
};

// Sessions are checked on every request, so settings are cached. Short enough for other API replicas to follow quickly
const CACHE_TTL_MS = 5_000;
let cache: { value: Promise<AccessSettings>; expiresAt: number } | null = null;

export function encryptSecret(secret: string) {
  if (!env.BETTER_AUTH_SECRET) {
    throw new InvalidOperationError("Set BETTER_AUTH_SECRET on the server first. It protects the client secrets stored here");
  }
  return symmetricEncrypt({ key: env.BETTER_AUTH_SECRET, data: secret });
}

async function decryptSecret(encrypted: string) {
  try {
    return env.BETTER_AUTH_SECRET ? await symmetricDecrypt({ key: env.BETTER_AUTH_SECRET, data: encrypted }) : null;
  } catch {
    return null;
  }
}

// Reads the stored settings, skipping the cache. Use it when changing them
export async function loadAccessSettings(): Promise<AccessSettings> {
  const doc = await InstanceSettingsModel.findById(INSTANCE_SETTINGS_ID).lean();
  const { providers = [], ...stored } = doc?.access ?? {};
  return {
    ...DEFAULT_ACCESS_SETTINGS,
    ...stored,
    providers: await Promise.all(
      providers.map(async (provider) => ({
        id: provider.id,
        enabled: provider.enabled,
        clientId: provider.clientId,
        clientSecret: await decryptSecret(provider.clientSecret),
        tenantId: provider.tenantId ?? null,
        url: provider.url ?? null,
      })),
    ),
  };
}

export function getAccessSettings(): Promise<AccessSettings> {
  if (cache && cache.expiresAt > Date.now()) {
    return cache.value;
  }
  const entry = { value: loadAccessSettings(), expiresAt: Date.now() + CACHE_TTL_MS };
  cache = entry;
  entry.value.catch(() => {
    if (cache === entry) cache = null;
  });
  return entry.value;
}

export function clearAccessSettingsCache() {
  cache = null;
}

// FORCE_PASSWORD_SIGN_IN is the way back in when the only provider left stops working
export const passwordAllowed = (settings: Pick<AccessSettings, "passwordSignIn">) =>
  settings.passwordSignIn || env.FORCE_PASSWORD_SIGN_IN;

export const isUsable = (provider: OAuthProviderSettings) => provider.enabled && provider.clientSecret !== null;

export const usableProviders = (settings: Pick<AccessSettings, "providers">) => settings.providers.filter(isUsable);
