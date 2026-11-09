export const AUDIT_GROUPS = ["auth", "access", "tournaments", "instance"] as const;
export type AuditGroup = (typeof AUDIT_GROUPS)[number];

export type AuditSeverity = "info" | "notice" | "critical";

type AuditActionDefinition = { group: AuditGroup; severity: AuditSeverity };

const defineActions = <T extends Record<string, AuditActionDefinition>>(actions: T) => actions;

export const AUDIT_ACTIONS = defineActions({
  "auth.sign_in": { group: "auth", severity: "info" },
  "auth.sign_in_failed": { group: "auth", severity: "notice" },
  "auth.password_changed": { group: "auth", severity: "notice" },
  "auth.password_reset": { group: "auth", severity: "notice" },
  "auth.two_factor_enabled": { group: "auth", severity: "notice" },
  "auth.two_factor_disabled": { group: "auth", severity: "critical" },
  "auth.sessions_revoked": { group: "auth", severity: "info" },

  "user.profile_updated": { group: "access", severity: "info" },
  "user.email_changed": { group: "access", severity: "notice" },
  "user.password_reset_sent": { group: "access", severity: "notice" },
  "user.two_factor_disabled": { group: "access", severity: "critical" },
  "user.sessions_revoked": { group: "access", severity: "notice" },
  "user.suspended": { group: "access", severity: "critical" },
  "user.unsuspended": { group: "access", severity: "notice" },
  "user.deleted": { group: "access", severity: "critical" },

  "invitation.created": { group: "access", severity: "notice" },
  "invitation.resent": { group: "access", severity: "info" },
  "invitation.link_created": { group: "access", severity: "notice" },
  "invitation.revoked": { group: "access", severity: "info" },
  "invitation.accepted": { group: "access", severity: "notice" },

  "role.created": { group: "access", severity: "notice" },
  "role.updated": { group: "access", severity: "critical" },
  "role.deleted": { group: "access", severity: "critical" },
  "role.assigned": { group: "access", severity: "critical" },
  "role.unassigned": { group: "access", severity: "critical" },

  "tournament.created": { group: "tournaments", severity: "info" },
  "tournament.updated": { group: "tournaments", severity: "info" },
  "tournament.deleted": { group: "tournaments", severity: "critical" },

  "instance.game_enabled": { group: "instance", severity: "notice" },
  "instance.game_disabled": { group: "instance", severity: "notice" },
});

export type AuditAction = keyof typeof AUDIT_ACTIONS;

export const AUDIT_ACTION_KEYS = Object.keys(AUDIT_ACTIONS) as [AuditAction, ...AuditAction[]];

export const AUDIT_TARGET_TYPES = ["user", "role", "tournament", "invitation"] as const;
export type AuditTargetType = (typeof AUDIT_TARGET_TYPES)[number];

export const AUDIT_ACTOR_TYPES = ["user", "system", "anonymous"] as const;
export type AuditActorType = (typeof AUDIT_ACTOR_TYPES)[number];

export function auditActionsInGroup(group: AuditGroup): AuditAction[] {
  return (Object.keys(AUDIT_ACTIONS) as AuditAction[]).filter((action) => AUDIT_ACTIONS[action].group === group);
}
