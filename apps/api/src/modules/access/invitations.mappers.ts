import { DEFAULT_ROLE_COLOR } from "@anymatch/contracts";
import type { Invitation, Role, Tournament } from "@anymatch/db";

export type PopulatedInvitation = Omit<Invitation, "roles"> & {
  _id: unknown;
  roles: {
    role: (Pick<Role, "name" | "color"> & { _id: unknown }) | null;
    tournament: (Pick<Tournament, "name"> & { _id: unknown }) | null;
  }[];
};

export function toInvitationDto(invitation: PopulatedInvitation, inviterName: string) {
  return {
    id: String(invitation._id),
    email: invitation.email,
    username: invitation.displayUsername,
    name: [invitation.firstName, invitation.lastName].filter(Boolean).join(" "),
    locale: invitation.locale,
    roles: invitation.roles.flatMap(({ role, tournament }) =>
      role
        ? [
          {
            roleId: String(role._id),
            name: role.name,
            color: role.color ?? DEFAULT_ROLE_COLOR,
            tournament: tournament ? { id: String(tournament._id), name: tournament.name } : null,
          },
        ]
        : [],
    ),
    invitedBy: { id: invitation.invitedBy, name: inviterName },
    expired: invitation.expiresAt <= new Date(),
    expiresAt: invitation.expiresAt.toISOString(),
    lastSentAt: invitation.lastSentAt?.toISOString() ?? null,
    createdAt: invitation.createdAt.toISOString(),
  };
}
