// Placeholder tournament details until the API exposes real ones.
// Derived from the id so every tournament renders the same data on each visit.

export type TournamentDetails = {
  format: string;
  region: string;
  teams: number;
  maxTeams: number;
  startsAt: Date | null;
  prizePool: number | null;
};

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
  const maxTeams = pick(MAX_TEAMS, seed >> 5);

  return {
    format: pick(FORMATS, seed >> 7),
    region: pick(REGIONS, seed >> 9),
    teams: seed % (maxTeams + 1),
    maxTeams,
    startsAt: seed % 4 === 0 ? null : new Date(Date.UTC(2026, 9, 1 + (seed % 60))),
    prizePool: pick(PRIZE_POOLS, seed >> 11),
  };
}
