import { oauthProviderInput, saveOAuthProviderInput, updateAccessSettingsInput } from "@ember/contracts";
import { router } from "../../core/trpc/init.js";
import { permissionProcedure, publicProcedure } from "../../core/trpc/procedures.js";
import "./instance.permissions.js";
import {
  getAccess,
  getSignInOptions,
  removeOAuthProvider,
  saveOAuthProvider,
  updateAccessSettings,
} from "./access.service.js";
import { getInstanceOverview } from "./instance.service.js";

const manageProcedure = permissionProcedure("instance.settings.manage");
const accessProcedure = permissionProcedure("instance.access.manage");

export const instanceRouter = router({
  overview: manageProcedure.query(() => getInstanceOverview()),

  signInOptions: publicProcedure.query(() => getSignInOptions()),

  access: accessProcedure.query(() => getAccess()),

  updateAccess: accessProcedure
    .input(updateAccessSettingsInput)
    .mutation(({ ctx, input }) => updateAccessSettings(input, ctx.session.user.id)),

  saveOAuthProvider: accessProcedure
    .input(saveOAuthProviderInput)
    .mutation(({ ctx, input }) => saveOAuthProvider(input, ctx.session.user.id)),

  removeOAuthProvider: accessProcedure
    .input(oauthProviderInput)
    .mutation(({ ctx, input }) => removeOAuthProvider(input.provider, ctx.session.user.id)),
});
