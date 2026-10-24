import type { CreateTournamentInput, UpdateTournamentInput } from "@anymatch/contracts";
import { RoleAssignmentModel, TournamentModel, withTransaction } from "@anymatch/db";
import { NotFoundError } from "../../core/errors.js";
import { toTournamentDto } from "./tournaments.mappers.js";

export async function listTournaments() {
  const tournaments = await TournamentModel.find().sort({ createdAt: -1 }).lean();
  return tournaments.map(toTournamentDto);
}

export async function getTournament(id: string) {
  const tournament = await TournamentModel.findById(id).lean();
  if (!tournament) {
    throw new NotFoundError("Tournament");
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
    throw new NotFoundError("Tournament");
  }
  return toTournamentDto(tournament);
}

export async function deleteTournament(id: string) {
  await withTransaction(async (session) => {
    const { deletedCount } = await TournamentModel.deleteOne({ _id: id }, { session });
    if (deletedCount === 0) {
      throw new NotFoundError("Tournament");
    }
    await RoleAssignmentModel.deleteMany({ tournament: id }, { session });
  });
}
