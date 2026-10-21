import type { CreateTournamentInput, UpdateTournamentInput } from "@anymatch/contracts";
import { RoleAssignmentModel, TournamentModel } from "@anymatch/db";
import { TRPCError } from "@trpc/server";

function toTournamentDto(tournament: { _id: unknown; name: string; game: string }) {
  return {
    id: String(tournament._id),
    name: tournament.name,
    game: tournament.game,
  };
}

export async function listTournaments() {
  const tournaments = await TournamentModel.find().sort({ createdAt: -1 }).lean();
  return tournaments.map(toTournamentDto);
}

export async function getTournament(id: string) {
  const tournament = await TournamentModel.findById(id).lean();
  if (!tournament) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Tournament not found" });
  }
  return toTournamentDto(tournament);
}

export async function createTournament(input: CreateTournamentInput) {
  const tournament = await TournamentModel.create(input);
  return toTournamentDto(tournament);
}

export async function updateTournament(id: string, input: UpdateTournamentInput) {
  const tournament = await TournamentModel.findByIdAndUpdate(id, { name: input.name }, { new: true }).lean();
  if (!tournament) {
    throw new TRPCError({ code: "NOT_FOUND" });
  }
  return toTournamentDto(tournament);
}

export async function deleteTournament(id: string) {
  await TournamentModel.deleteOne({ _id: id });
  await RoleAssignmentModel.deleteMany({ tournament: id });
}
