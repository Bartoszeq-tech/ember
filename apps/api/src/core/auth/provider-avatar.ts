import { createAuthMiddleware } from "better-auth/api";
import { decryptOAuthToken } from "better-auth/oauth2";

const placeholderAvatars = [/cdn\.discordapp\.com\/embed\/avatars\//, /user-default-pictures/];
function isRealAvatar(image: string | null | undefined): image is string {
  return !!image && !placeholderAvatars.some((pattern) => pattern.test(image));
}

export const syncProviderAvatar = createAuthMiddleware(async (ctx) => {
  const providerId = ctx.params?.id;
  const newSession = ctx.context.newSession;
  if (!ctx.path.startsWith("/callback/") || !providerId || !newSession || newSession.user.image) {
    return;
  }

  const provider = ctx.context.socialProviders.find((candidate) => candidate.id === providerId);
  if (!provider) {
    return;
  }

  try {
    const accounts = await ctx.context.internalAdapter.findAccounts(newSession.user.id);
    const account = accounts.find((candidate) => candidate.providerId === providerId);
    if (!account) {
      return;
    }

    const userInfo = await provider.getUserInfo({
      accessToken: account.accessToken ? await decryptOAuthToken(account.accessToken, ctx.context) : undefined,
      idToken: account.idToken ?? undefined,
    });

    const image = userInfo?.user.image;
    if (isRealAvatar(image)) {
      await ctx.context.internalAdapter.updateUser(newSession.user.id, { image });
    }
  } catch (error) {
    ctx.context.logger.error(`[auth] Failed to sync ${providerId} avatar`, error);
  }
});
