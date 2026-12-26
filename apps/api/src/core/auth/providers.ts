import type { AuthContext } from "better-auth";
import { discord, github, gitlab, google, microsoft } from "better-auth/social-providers";
import { DEFAULT_GITLAB_URL } from "@ember/contracts";
import { usableProviders, type AccessSettings, type OAuthProviderSettings } from "./settings.js";

type SocialProvider = AuthContext["socialProviders"][number];

// Signing in with a token obtained elsewhere isn't used here, so it's off where a provider supports it
function buildProvider({ id, clientId, clientSecret, tenantId, url }: OAuthProviderSettings): SocialProvider {
  const credentials = { clientId, clientSecret: clientSecret! };
  switch (id) {
    case "google":
      return google({ ...credentials, prompt: "select_account", disableIdTokenSignIn: true }) as SocialProvider;
    case "github":
      return github(credentials) as SocialProvider;
    case "discord":
      return discord(credentials) as SocialProvider;
    case "gitlab":
      return gitlab({
        ...credentials,
        issuer: url ?? DEFAULT_GITLAB_URL,
        // GitLab reports a confirmed email as a date, which better-auth doesn't look at
        mapProfileToUser: (profile) => ({ emailVerified: !!(profile as { confirmed_at?: string | null }).confirmed_at }),
      }) as SocialProvider;
    case "microsoft":
      return microsoft({
        ...credentials,
        tenantId: tenantId!,
        prompt: "select_account",
        disableIdTokenSignIn: true,
        disableProfilePhoto: true,
        // Microsoft doesn't say whether an email is verified. A tenant is always set, and its administrators
        // decide which addresses its accounts have, so those can be trusted
        mapProfileToUser: (profile) => {
          const email = profile.email ?? profile.preferred_username;
          return { email, emailVerified: !!email };
        },
      }) as SocialProvider;
  }
}

export function buildSocialProviders(settings: AccessSettings): SocialProvider[] {
  return usableProviders(settings).map(buildProvider);
}
