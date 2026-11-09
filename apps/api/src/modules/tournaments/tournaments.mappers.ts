import type { Tournament } from "@anymatch/db";
import { assetUrl, type AssetRef } from "../../core/uploads/index.js";

export type TournamentRecord = Omit<Tournament, "logo" | "banner"> & {
  _id: unknown;
  logo?: AssetRef | null;
  banner?: AssetRef | null;
};

export const TOURNAMENT_IMAGES = [
  { path: "logo", select: "key" },
  { path: "banner", select: "key" },
];

export type PopulatedImages = { logo: AssetRef | null; banner: AssetRef | null };

export function toTournamentDto(tournament: TournamentRecord) {
  return {
    id: String(tournament._id),
    name: tournament.name,
    game: tournament.game,
    color: tournament.color ?? null,
    logoUrl: assetUrl(tournament.logo),
    bannerUrl: assetUrl(tournament.banner),
  };
}
