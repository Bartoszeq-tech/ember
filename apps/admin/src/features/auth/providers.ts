import type { OAuthProvider } from "@ember/contracts";
import { DiscordIcon, GitHubIcon, GitLabIcon, GoogleIcon, MicrosoftIcon } from "./components/provider-icons";

type ProviderInfo = {
  label: string;
  icon: React.ComponentType<React.ComponentProps<"svg">>;
};

export const oauthProviders: Record<OAuthProvider, ProviderInfo> = {
  google: { label: "Google", icon: GoogleIcon },
  microsoft: { label: "Microsoft", icon: MicrosoftIcon },
  github: { label: "GitHub", icon: GitHubIcon },
  gitlab: { label: "GitLab", icon: GitLabIcon },
  discord: { label: "Discord", icon: DiscordIcon },
};

// Codes better-auth and our own registration rules add to the address when a provider sign-in fails
const errorMessages: Record<string, string> = {
  signup_disabled: "There's no account for that email. Ask an administrator for an invitation.",
  email_not_verified: "Your email isn't verified with that provider. Verify it there, then try again.",
  email_not_found: "That provider didn't share your email address, which is needed to sign in.",
  account_not_linked:
    "An account with that email already exists. Sign in the way you usually do, then connect the provider under Account → Security.",
  account_already_linked_to_different_user: "That account is already connected to someone else here.",
  ACCOUNT_SUSPENDED: "This account is suspended. Contact an administrator.",
  access_denied: "You cancelled signing in with the provider.",
  oauth_provider_not_found: "That sign-in provider isn't turned on any more.",
  invalid_code: "The provider refused the sign-in. An administrator may need to check its client ID and secret.",
  unable_to_get_user_info: "The provider didn't return your profile. Try again in a moment.",
  unable_to_link_account: "That account couldn't be connected. Make sure its email is verified.",
  state_mismatch: "That sign-in was started in another tab or took too long. Try again.",
  please_restart_the_process: "That sign-in took too long. Try again.",
};

export function describeOAuthError(code: string) {
  return errorMessages[code] ?? `Something went wrong with the provider (${code.replaceAll("_", " ")}). Try again.`;
}
