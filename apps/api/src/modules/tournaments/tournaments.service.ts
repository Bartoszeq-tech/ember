import type { CreateTournamentInput, UpdateTournamentInput } from "@anymatch/contracts";
import { RoleAssignmentModel, TournamentModel, withTransaction } from "@anymatch/db";
import { audit, auditNoop, diff, targets } from "../../core/audit/index.js";
import { InvalidOperationError, NotFoundError } from "../../core/errors.js";
import { claimAsset, deleteAssets, releaseAssets } from "../../core/uploads/index.js";
import { isGameEnabled } from "../instance/instance.service.js";
import { TOURNAMENT_IMAGES, toTournamentDto, type PopulatedImages } from "./tournaments.mappers.js";

const IMAGE_FIELDS = ["logo", "banner"] as const;

const refId = (value: unknown) => {
  if (value == null) {
    return null;
  }
  return typeof value === "object" && "_id" in value ? String(value._id) : String(value);
};

const snapshot = (tournament: { name: string; logo?: unknown; banner?: unknown }) => ({
  name: tournament.name,
  logo: refId(tournament.logo),
  banner: refId(tournament.banner),
});

export async function listTournaments() {
  const tournaments = await TournamentModel.find()
    .sort({ createdAt: -1 })
    .populate<PopulatedImages>(TOURNAMENT_IMAGES)
    .lean();
  return tournaments.map(toTournamentDto);
}

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export async function searchTournaments({ query, limit }: { query?: string; limit: number }) {
  const filter = query ? { name: { $regex: escapeRegex(query), $options: "i" } } : {};
  const [tournaments, total] = await Promise.all([
    TournamentModel.find(filter).sort({ createdAt: -1 }).limit(limit).populate<PopulatedImages>(TOURNAMENT_IMAGES).lean(),
    TournamentModel.countDocuments(filter),
  ]);
  return { items: tournaments.map(toTournamentDto), total };
}

export async function getTournament(id: string) {
  const tournament = await TournamentModel.findById(id).populate<PopulatedImages>(TOURNAMENT_IMAGES).lean();
  if (!tournament) {
    throw new NotFoundError("Tournament");
  }
  return toTournamentDto(tournament);
}

export async function createTournament(input: CreateTournamentInput) {
  if (!(await isGameEnabled(input.game))) {
    throw new InvalidOperationError("This game is disabled in the instance settings");
  }
  return withTransaction(async () => {
    const tournament = await new TournamentModel(input).save();
    await audit("tournament.created", {
      target: targets.tournament(tournament),
      tournamentId: String(tournament._id),
      meta: { game: tournament.game },
    });
    return toTournamentDto({ ...tournament.toObject(), logo: null, banner: null });
  });
}

export async function updateTournament(id: string, input: UpdateTournamentInput, userId: string) {
  const { dto, replaced } = await withTransaction(async () => {
    const before = await TournamentModel.findById(id).lean();
    if (!before) {
      throw new NotFoundError("Tournament");
    }
    const previous = snapshot(before);

    const update: Record<string, unknown> = {};
    if (input.name !== undefined) {
      update.name = input.name;
    }

    const replaced: string[] = [];
    for (const field of IMAGE_FIELDS) {
      const next = input[field];
      if (next === undefined || next === previous[field]) {
        continue;
      }
      if (next) {
        await claimAsset(next, { purpose: `tournament.${field}`, targetId: id, userId });
      }
      if (previous[field]) {
        replaced.push(previous[field]);
      }
      update[field] = next;
    }
    await releaseAssets(replaced);

    const tournament = await TournamentModel.findByIdAndUpdate(id, update, { new: true })
      .populate<PopulatedImages>(TOURNAMENT_IMAGES)
      .lean();
    if (!tournament) {
      throw new NotFoundError("Tournament");
    }

    const changes = diff(previous, snapshot(tournament), ["name", "logo", "banner"]);
    if (changes.length) {
      await audit("tournament.updated", { target: targets.tournament(tournament), tournamentId: id, changes });
    } else {
      auditNoop();
    }
    return { dto: toTournamentDto(tournament), replaced };
  });

  await deleteAssets(replaced);
  return dto;
}

export async function deleteTournament(id: string) {
  const images = await withTransaction(async () => {
    const tournament = await TournamentModel.findOneAndDelete({ _id: id }).lean();
    if (!tournament) {
      throw new NotFoundError("Tournament");
    }
    const { deletedCount } = await RoleAssignmentModel.deleteMany({ tournament: id });
    const images = IMAGE_FIELDS.flatMap((field) => refId(tournament[field]) ?? []);
    await releaseAssets(images);
    await audit("tournament.deleted", {
      target: targets.tournament(tournament),
      tournamentId: id,
      meta: { game: tournament.game, roleAssignmentsRemoved: deletedCount },
    });
    return images;
  });

  await deleteAssets(images);
}
