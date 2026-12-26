import type { AuditAction, AuditGroup } from "@ember/contracts";
import { oauthProviders } from "@/features/auth/providers";

// Read as "<actor> <phrase> <target>"; typed against the catalog so a new action can't ship without a label
export const actionPhrases: Record<AuditAction, string> = {
  "auth.sign_in": "signed in",
  "auth.sign_in_failed": "failed to sign in",
  "auth.password_changed": "changed their password",
  "auth.password_reset": "reset their password",
  "auth.two_factor_enabled": "turned on two-factor authentication",
  "auth.two_factor_disabled": "turned off two-factor authentication",
  "auth.sessions_revoked": "signed out of their sessions",
  "auth.avatar_changed": "changed their profile picture",
  "auth.account_linked": "connected an account",
  "auth.account_unlinked": "disconnected an account",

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
  "invitation.accepted": "accepted their invitation",

  "role.created": "created the role",
  "role.updated": "edited the role",
  "role.deleted": "deleted the role",
  "role.assigned": "assigned a role to",
  "role.unassigned": "removed a role from",

  "board.created": "created the board",
  "board.updated": "updated the board",
  "board.deleted": "deleted the board",
  "board.exported": "exported the board",
  "board.member_added": "added a member to",
  "board.member_role_changed": "changed a member's role on",
  "board.member_removed": "removed a member from",
  "board.left": "left the board",

  "card.created": "created the card",
  "card.renamed": "renamed the card",
  "card.moved": "moved the card",
  "card.completed": "finished the card",
  "card.reopened": "reopened the card",
  "card.assignees_changed": "changed who's assigned to the card",
  "card.due_date_changed": "changed the due date of the card",
  "card.edited": "edited the card",
  "card.commented": "commented on the card",
  "card.comment_deleted": "deleted a comment on the card",
  "card.archived": "archived the card",
  "card.restored": "restored the card",
  "card.deleted": "deleted the card",
  "list.deleted": "deleted the list",
  "section.deleted": "deleted the section",

  "instance.access_updated": "changed the access settings",
  "instance.oauth_provider_saved": "changed the sign-in provider",
  "instance.oauth_provider_removed": "removed the sign-in provider",
};

// Self-service auth events name the actor already, so repeating them as the target reads badly
export const selfActions = new Set<AuditAction>([
  "auth.sign_in",
  "auth.password_changed",
  "auth.password_reset",
  "auth.two_factor_enabled",
  "auth.two_factor_disabled",
  "auth.sessions_revoked",
  "auth.account_linked",
  "auth.account_unlinked",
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
  "auth.avatar_changed": "Profile picture changed",
  "auth.account_linked": "Account connected",
  "auth.account_unlinked": "Account disconnected",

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

  "board.created": "Board created",
  "board.updated": "Board updated",
  "board.deleted": "Board deleted",
  "board.exported": "Board exported",
  "board.member_added": "Board member added",
  "board.member_role_changed": "Board member role changed",
  "board.member_removed": "Board member removed",
  "board.left": "Left a board",

  "card.created": "Card created",
  "card.renamed": "Card renamed",
  "card.moved": "Card moved to another list",
  "card.completed": "Card finished",
  "card.reopened": "Card reopened",
  "card.assignees_changed": "Card assignees changed",
  "card.due_date_changed": "Card due date changed",
  "card.edited": "Card edited",
  "card.commented": "Comment added",
  "card.comment_deleted": "Comment deleted",
  "card.archived": "Card archived",
  "card.restored": "Card restored",
  "card.deleted": "Card deleted",
  "list.deleted": "List deleted",
  "section.deleted": "Section deleted",

  "instance.access_updated": "Access settings changed",
  "instance.oauth_provider_saved": "Sign-in provider changed",
  "instance.oauth_provider_removed": "Sign-in provider removed",
};

export const groupLabels: Record<AuditGroup, string> = {
  auth: "Sign-in & security",
  access: "Users & roles",
  boards: "Boards",
  cards: "Cards & lists",
  instance: "Instance",
};

export const fieldLabels: Record<string, string> = {
  name: "Name",
  displayUsername: "Username",
  email: "Email",
  description: "Description",
  color: "Color",
  permissions: "Permissions",
  role: "Role",
  banner: "Banner",
  title: "Title",
  list: "List",
  assignees: "Assignees",
  dueDate: "Due date",
  passwordSignIn: "Password sign-in",
  linkByEmail: "Match accounts by email",
  enabled: "Turned on",
  clientId: "Client ID",
  tenantId: "Tenant",
  url: "Address",
};

// The part of a card a "card.edited" event is about. Falls back to the key, so new card features still show up
const cardParts: Record<string, string> = {
  labels: "labels",
  customFields: "custom fields",
  description: "description",
  checklist: "checklists",
  links: "links",
};

export const describeCardPart = (part: unknown) => (typeof part === "string" ? (cardParts[part] ?? part) : null);

// Fields holding an uploaded image id; their changes read as "uploaded", "replaced" or "removed"
export const imageFields = new Set<string>(["banner"]);

export const metaLabels: Record<string, string> = {
  method: "Method",
  reason: "Reason",
  identifier: "Tried",
  count: "Sessions",
  sessionsEnded: "Sessions ended",
  assignmentsRemoved: "Assignments removed",
  roleAssignmentsRemoved: "Assignments removed",
  membersRemoved: "Members removed",
  boardMembershipsRemoved: "Board memberships removed",
  listsRemoved: "Lists removed",
  cardsRemoved: "Cards removed",
  commentBy: "Comment by",
  role: "Role",
  emailRequested: "Emailed",
  email: "Email",
  username: "Username",
  scope: "Scope",
  provider: "Provider",
  secretReplaced: "Secret replaced",
  accountsDisconnected: "Accounts disconnected",
};

export const signInMethods: Record<string, string> = {
  email: "Email & password",
  username: "Username & password",
  "two-factor": "Two-factor code",
  ...Object.fromEntries(Object.entries(oauthProviders).map(([id, { label }]) => [id, label])),
};
