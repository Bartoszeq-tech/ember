// Placeholder tournament details until the API exposes real ones.
// Derived from the id so every tournament renders the same data on each visit.

export type TournamentStatus = "not_started" | "registration" | "running" | "completed" | "cancelled";

export type TournamentDetails = {
  status: TournamentStatus;
  format: string;
  region: string;
  teams: number;
  maxTeams: number;
  startsAt: Date | null;
  prizePool: number | null;
};

const STATUSES: TournamentStatus[] = ["not_started", "registration", "running", "completed", "cancelled"];
const FORMATS = ["Single elimination", "Double elimination", "Swiss + playoffs", "Round robin"];
const REGIONS = ["EU", "NA", "APAC", "LATAM"];
const MAX_TEAMS = [8, 16, 32];
const PRIZE_POOLS = [null, null, 500, 1000, 2500, 5000, 10000];

function hash(value: string) {
  let result = 0;
  for (const char of value) {
    result = (result * 31 + char.charCodeAt(0)) | 0;
  }
  return Math.abs(result);
}

function pick<T>(items: T[], seed: number) {
  return items[seed % items.length];
}

export function getPlaceholderDetails(id: string): TournamentDetails {
  const seed = hash(id);
  const status = pick(STATUSES, seed >> 3);
  const maxTeams = pick(MAX_TEAMS, seed >> 5);
  const teams = status === "not_started" ? 0 : status === "registration" ? (seed % maxTeams) + 1 : maxTeams;

  return {
    status,
    format: pick(FORMATS, seed >> 7),
    region: pick(REGIONS, seed >> 9),
    teams,
    maxTeams,
    startsAt: seed % 4 === 0 ? null : new Date(Date.UTC(2026, 9, 1 + (seed % 60))),
    prizePool: pick(PRIZE_POOLS, seed >> 11),
  };
}
