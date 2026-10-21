import { createHmac, timingSafeEqual } from "node:crypto";
import type { BetterAuthPlugin } from "better-auth";
import { createAuthMiddleware } from "better-auth/api";
import { deleteSessionCookie, expireCookie } from "better-auth/cookies";
import { generateRandomString } from "better-auth/crypto";

const TWO_FACTOR_COOKIE_NAME = "two_factor";
const TRUST_DEVICE_COOKIE_NAME = "trust_device";
const TWO_FACTOR_COOKIE_MAX_AGE = 10 * 60;
const TRUST_DEVICE_MAX_AGE = 30 * 24 * 60 * 60;

function signTrustToken(secret: string, userId: string, trustIdentifier: string) {
  return createHmac("sha256", secret).update(`${userId}!${trustIdentifier}`).digest("base64url");
}

function safeEqual(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

type OAuthTwoFactorOptions = {
  twoFactorPage: string;
};

/**
 * better-auth's two-factor plugin only challenges email/username sign-ins, so a Discord or Twitch
 * login would skip 2FA entirely. This applies the same challenge to OAuth callbacks: the fresh
 * session is discarded and replaced with the plugin's pending-2FA cookie, so its verify endpoints
 * (`/two-factor/verify-totp`, `/two-factor/verify-backup-code`) finish the sign-in.
 */
export const oauthTwoFactor = ({ twoFactorPage }: OAuthTwoFactorOptions) =>
  ({
    id: "oauth-two-factor",
    hooks: {
      after: [
        {
          matcher: (context) => !!context.path?.startsWith("/callback/"),
          handler: createAuthMiddleware(async (ctx) => {
            const data = ctx.context.newSession;
            if (!data?.user.twoFactorEnabled) {
              return;
            }

            // A device trusted during an earlier 2FA sign-in skips the challenge, as with passwords
            const trustCookie = ctx.context.createAuthCookie(TRUST_DEVICE_COOKIE_NAME, { maxAge: TRUST_DEVICE_MAX_AGE });
            const trustValue = await ctx.getSignedCookie(trustCookie.name, ctx.context.secret);
            if (trustValue) {
              const [token, trustIdentifier] = trustValue.split("!");
              if (token && trustIdentifier && safeEqual(token, signTrustToken(ctx.context.secret, data.user.id, trustIdentifier))) {
                const record = await ctx.context.internalAdapter.findVerificationValue(trustIdentifier);
                if (record && record.value === data.user.id && record.expiresAt > new Date()) {
                  return;
                }
              }
              expireCookie(ctx, trustCookie);
            }

            deleteSessionCookie(ctx, true);
            await ctx.context.internalAdapter.deleteSession(data.session.token);
            ctx.context.setNewSession(null);

            const twoFactorCookie = ctx.context.createAuthCookie(TWO_FACTOR_COOKIE_NAME, {
              maxAge: TWO_FACTOR_COOKIE_MAX_AGE,
            });
            const identifier = `2fa-${generateRandomString(20)}`;
            const expiresAt = new Date(Date.now() + TWO_FACTOR_COOKIE_MAX_AGE * 1000);
            await ctx.context.internalAdapter.createVerificationValue({ value: data.user.id, identifier, expiresAt });
            // The verify endpoints read this counter to cap attempts per challenge
            await ctx.context.internalAdapter.createVerificationValue({
              value: "0",
              identifier: `2fa-attempts-${identifier}`,
              expiresAt,
            });
            await ctx.setSignedCookie(twoFactorCookie.name, identifier, ctx.context.secret, twoFactorCookie.attributes);

            throw ctx.redirect(twoFactorPage);
          }),
        },
      ],
    },
  }) satisfies BetterAuthPlugin;
