import type { AuditAction, AuditGroup } from "@anymatch/contracts";

// Read as "<actor> <phrase> <target>"; typed against the catalog so a new action can't ship without a label
export const actionPhrases: Record<AuditAction, string> = {
  "auth.sign_in": "signed in",
  "auth.sign_in_failed": "failed to sign in",
  "auth.password_changed": "changed their password",
  "auth.password_reset": "reset their password",
  "auth.two_factor_enabled": "turned on two-factor authentication",
  "auth.two_factor_disabled": "turned off two-factor authentication",
  "auth.sessions_revoked": "signed out of their sessions",

  "user.profile_updated": "updated the profile of",
  "user.email_changed": "changed the email of",
  "user.password_reset_sent": "sent a password reset link to",
  "user.two_factor_disabled": "turned off two-factor authentication for",
  "user.sessions_revoked": "signed out every session of",
  "user.suspended": "suspended",
  "user.unsuspended": "lifted the suspension of",
  "user.deleted": "deleted",

  "invitation.created": "invited",
  "invitation.resent": "resent the invitation to",
  "invitation.link_created": "created a new invitation link for",
  "invitation.revoked": "revoked the invitation to",
  "invitation.accepted": "accepted the invitation for",

  "role.created": "created the role",
  "role.updated": "edited the role",
  "role.deleted": "deleted the role",
  "role.assigned": "assigned a role to",
  "role.unassigned": "removed a role from",

  "tournament.created": "created the tournament",
  "tournament.updated": "updated the tournament",
  "tournament.deleted": "deleted the tournament",

  "instance.game_enabled": "enabled a game module",
  "instance.game_disabled": "disabled a game module",
};

// Self-service auth events name the actor already, so repeating them as the target reads badly
export const selfActions = new Set<AuditAction>([
  "auth.sign_in",
  "auth.password_changed",
  "auth.password_reset",
  "auth.two_factor_enabled",
  "auth.two_factor_disabled",
  "auth.sessions_revoked",
]);

// Short names for pickers and filters
export const actionNames: Record<AuditAction, string> = {
  "auth.sign_in": "Sign-in",
  "auth.sign_in_failed": "Failed sign-in",
  "auth.password_changed": "Password changed",
  "auth.password_reset": "Password reset",
  "auth.two_factor_enabled": "Two-factor turned on",
  "auth.two_factor_disabled": "Two-factor turned off",
  "auth.sessions_revoked": "Signed out of sessions",

  "user.profile_updated": "Profile updated",
  "user.email_changed": "Email changed",
  "user.password_reset_sent": "Password reset sent",
  "user.two_factor_disabled": "Two-factor turned off by admin",
  "user.sessions_revoked": "Sessions ended by admin",
  "user.suspended": "User suspended",
  "user.unsuspended": "Suspension lifted",
  "user.deleted": "User deleted",

  "invitation.created": "Invitation sent",
  "invitation.resent": "Invitation resent",
  "invitation.link_created": "Invitation link created",
  "invitation.revoked": "Invitation revoked",
  "invitation.accepted": "Invitation accepted",

  "role.created": "Role created",
  "role.updated": "Role edited",
  "role.deleted": "Role deleted",
  "role.assigned": "Role assigned",
  "role.unassigned": "Role removed",

  "tournament.created": "Tournament created",
  "tournament.updated": "Tournament updated",
  "tournament.deleted": "Tournament deleted",

  "instance.game_enabled": "Game module enabled",
  "instance.game_disabled": "Game module disabled",
};

export const groupLabels: Record<AuditGroup, string> = {
  auth: "Sign-in & security",
  access: "Users & roles",
  tournaments: "Tournaments",
  instance: "Instance settings",
};

export const fieldLabels: Record<string, string> = {
  name: "Name",
  displayUsername: "Username",
  email: "Email",
  description: "Description",
  color: "Color",
  permissions: "Permissions",
  logo: "Logo",
  banner: "Banner",
};

export const imageFields = new Set(["logo", "banner"]);

export const metaLabels: Record<string, string> = {
  method: "Method",
  reason: "Reason",
  identifier: "Tried",
  game: "Game",
  count: "Sessions",
  sessionsEnded: "Sessions ended",
  assignmentsRemoved: "Assignments removed",
  roleAssignmentsRemoved: "Assignments removed",
  emailRequested: "Emailed",
  email: "Email",
  username: "Username",
  scope: "Scope",
};

export const signInMethods: Record<string, string> = {
  email: "Email & password",
  username: "Username & password",
  "two-factor": "Two-factor code",
  discord: "Discord",
  twitch: "Twitch",
  social: "Social sign-in",
};
