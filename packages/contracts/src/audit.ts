export const AUDIT_GROUPS = ["auth", "access", "boards", "cards", "instance"] as const;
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
  "auth.avatar_changed": { group: "auth", severity: "info" },
  "auth.account_linked": { group: "auth", severity: "notice" },
  "auth.account_unlinked": { group: "auth", severity: "notice" },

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

  "board.created": { group: "boards", severity: "info" },
  "board.updated": { group: "boards", severity: "info" },
  "board.deleted": { group: "boards", severity: "critical" },
  "board.exported": { group: "boards", severity: "notice" },
  "board.member_added": { group: "boards", severity: "info" },
  "board.member_role_changed": { group: "boards", severity: "notice" },
  "board.member_removed": { group: "boards", severity: "notice" },
  "board.left": { group: "boards", severity: "info" },

  "card.created": { group: "cards", severity: "info" },
  "card.renamed": { group: "cards", severity: "info" },
  "card.moved": { group: "cards", severity: "info" },
  "card.completed": { group: "cards", severity: "info" },
  "card.reopened": { group: "cards", severity: "info" },
  "card.assignees_changed": { group: "cards", severity: "info" },
  "card.due_date_changed": { group: "cards", severity: "info" },
  // Any other part of a card; which one is in meta.part
  "card.edited": { group: "cards", severity: "info" },
  // The text isn't kept in the log, so deleting a comment really removes it; meta.comment is its id
  "card.commented": { group: "cards", severity: "info" },
  "card.comment_deleted": { group: "cards", severity: "info" },
  "card.archived": { group: "cards", severity: "info" },
  "card.restored": { group: "cards", severity: "info" },
  "card.deleted": { group: "cards", severity: "notice" },
  "list.deleted": { group: "cards", severity: "notice" },
  "section.deleted": { group: "cards", severity: "notice" },

  "instance.access_updated": { group: "instance", severity: "critical" },
  "instance.oauth_provider_saved": { group: "instance", severity: "critical" },
  "instance.oauth_provider_removed": { group: "instance", severity: "critical" },
});

export type AuditAction = keyof typeof AUDIT_ACTIONS;

export const AUDIT_ACTION_KEYS = Object.keys(AUDIT_ACTIONS) as [AuditAction, ...AuditAction[]];

export const AUDIT_TARGET_TYPES = ["user", "role", "invitation", "board", "section", "list", "card"] as const;
export type AuditTargetType = (typeof AUDIT_TARGET_TYPES)[number];

export const AUDIT_ACTOR_TYPES = ["user", "system", "anonymous"] as const;
export type AuditActorType = (typeof AUDIT_ACTOR_TYPES)[number];

export function auditActionsInGroup(group: AuditGroup): AuditAction[] {
  return (Object.keys(AUDIT_ACTIONS) as AuditAction[]).filter((action) => AUDIT_ACTIONS[action].group === group);
}
