import { z } from "zod";

export const OAUTH_PROVIDERS = ["google", "microsoft", "github", "gitlab", "discord"] as const;
export type OAuthProvider = (typeof OAUTH_PROVIDERS)[number];

export const DEFAULT_ACCESS_SETTINGS = {
  passwordSignIn: true,
  linkByEmail: true,
};

export const DEFAULT_GITLAB_URL = "https://gitlab.com";

// Only the fields that are sent change
export const updateAccessSettingsInput = z
  .object({
    passwordSignIn: z.boolean(),
    linkByEmail: z.boolean(),
  })
  .partial();

/**
 * Microsoft only confirms who owns an email inside one organisation, so signing in through its shared "common"
 * endpoints would let anyone claim any address. That's why a tenant is required.
 */
const tenantId = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9][a-z0-9.-]*$/, "Enter the tenant's ID or domain")
  .refine((value) => !["common", "organizations", "consumers"].includes(value), "Enter your own tenant's ID, not a shared one");

const gitlabUrl = z
  .string()
  .trim()
  .url("Enter a full address like https://gitlab.example.com")
  .regex(/^https?:\/\//i, "Enter a full address like https://gitlab.example.com")
  .transform((value) => value.replace(/\/+$/, ""));

export const saveOAuthProviderInput = z
  .object({
    provider: z.enum(OAUTH_PROVIDERS),
    enabled: z.boolean(),
    clientId: z.string().trim().min(1, "Enter the client ID").max(500),
    // Left out to keep the stored one, which is never sent back
    clientSecret: z.string().trim().min(1, "Enter the client secret").max(2000).optional(),
    tenantId: tenantId.optional(),
    url: gitlabUrl.optional(),
  })
  .refine((value) => value.provider !== "microsoft" || !!value.tenantId, {
    message: "Enter the tenant ID",
    path: ["tenantId"],
  });

export const oauthProviderInput = z.object({ provider: z.enum(OAUTH_PROVIDERS) });

export type UpdateAccessSettingsInput = z.infer<typeof updateAccessSettingsInput>;
export type SaveOAuthProviderInput = z.infer<typeof saveOAuthProviderInput>;
