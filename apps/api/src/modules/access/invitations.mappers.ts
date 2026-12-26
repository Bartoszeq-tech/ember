import { DEFAULT_ROLE_COLOR, type RoleColor } from "@ember/contracts";
import type { Invitation, Role } from "@ember/db";

export type PopulatedInvitation = Omit<Invitation, "roles"> & {
  _id: unknown;
  roles: ((Pick<Role, "name" | "color"> & { _id: unknown }) | null)[];
};

export function toInvitationDto(invitation: PopulatedInvitation, inviterName: string) {
  return {
    id: String(invitation._id),
    email: invitation.email,
    username: invitation.displayUsername,
    name: invitation.name,
    locale: invitation.locale,
    roles: invitation.roles.flatMap((role) =>
      role ? [{ roleId: String(role._id), name: role.name, color: (role.color ?? DEFAULT_ROLE_COLOR) as RoleColor }] : [],
    ),
    invitedBy: { id: invitation.invitedBy, name: inviterName },
    expired: invitation.expiresAt <= new Date(),
    expiresAt: invitation.expiresAt.toISOString(),
    lastSentAt: invitation.lastSentAt?.toISOString() ?? null,
    createdAt: invitation.createdAt.toISOString(),
  };
}
