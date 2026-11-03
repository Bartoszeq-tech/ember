import type { CreateTournamentInput, UpdateTournamentInput } from "@anymatch/contracts";
import { RoleAssignmentModel, TournamentModel, withTransaction } from "@anymatch/db";
import { audit, auditNoop, diff, targets } from "../../core/audit/index.js";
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
  return withTransaction(async () => {
    const tournament = await new TournamentModel(input).save();
    await audit("tournament.created", {
      target: targets.tournament(tournament),
      tournamentId: String(tournament._id),
      meta: { game: tournament.game },
    });
    return toTournamentDto(tournament);
  });
}

export async function updateTournament(id: string, input: UpdateTournamentInput) {
  return withTransaction(async () => {
    const before = await TournamentModel.findById(id).lean();
    if (!before) {
      throw new NotFoundError("Tournament");
    }
    const tournament = await TournamentModel.findByIdAndUpdate(id, { name: input.name }, { new: true }).lean();
    if (!tournament) {
      throw new NotFoundError("Tournament");
    }
    const changes = diff(before, tournament, ["name"]);
    if (changes.length) {
      await audit("tournament.updated", { target: targets.tournament(tournament), tournamentId: id, changes });
    } else {
      auditNoop();
    }
    return toTournamentDto(tournament);
  });
}

export async function deleteTournament(id: string) {
  await withTransaction(async () => {
    const tournament = await TournamentModel.findOneAndDelete({ _id: id }).lean();
    if (!tournament) {
      throw new NotFoundError("Tournament");
    }
    const { deletedCount } = await RoleAssignmentModel.deleteMany({ tournament: id });
    await audit("tournament.deleted", {
      target: targets.tournament(tournament),
      tournamentId: id,
      meta: { game: tournament.game, roleAssignmentsRemoved: deletedCount },
    });
  });
}
