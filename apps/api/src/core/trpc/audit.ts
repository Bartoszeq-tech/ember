import { ANONYMOUS_ACTOR, getAuditScope, runInAuditScope, userActor } from "../audit/index.js";
import { env } from "../config/env.js";
import { t } from "./init.js";

// Every procedure runs in an audit scope, so audit() knows the actor and request without them being passed down
export const auditScope = t.middleware(({ ctx, type, path, meta, next }) => {
  const user = ctx.session?.user;
  const actor = user ? userActor(user) : ANONYMOUS_ACTOR;

  return runInAuditScope({ actor, request: ctx.request, log: ctx.log }, async () => {
    const result = await next();

    const scope = getAuditScope();
    if (type === "mutation" && result.ok && meta?.audit !== false && scope && scope.recorded === 0 && !scope.acknowledged) {
      const message =
        `Mutation "${path}" succeeded without recording an audit event. ` +
        `Call audit() in its service, auditNoop() when nothing changed, or mark it with .meta({ audit: false })`;
      if (env.NODE_ENV === "production") {
        ctx.log.warn({ path }, message);
      } else {
        throw new Error(message);
      }
    }

    return result;
  });
});
