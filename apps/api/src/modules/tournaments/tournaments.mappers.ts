import type { Tournament } from "@anymatch/db";

export function toTournamentDto(tournament: Tournament & { _id: unknown }) {
  return {
    id: String(tournament._id),
    name: tournament.name,
    game: tournament.game,
  };
}
