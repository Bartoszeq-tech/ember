// Placeholder tournament details until the API exposes real ones.
// Derived from the slug so every tournament renders the same data on each visit.

export type TournamentStatus = "not_started" | "registration" | "running" | "completed" | "cancelled";

export type TournamentDetails = {
  status: TournamentStatus;
  game: string;
  map: string;
  bannerUrl: string;
  format: string;
  region: string;
  teams: number;
  maxTeams: number;
  startsAt: Date;
  prizePool: number;
};

const MAPS = [
  { name: "Ascent", id: "7eaecc1b-4337-bbf6-6ab9-04b8f06b3319" },
  { name: "Bind", id: "2c9d57ec-4431-9c5e-2939-8f9ef6dd5cba" },
  { name: "Haven", id: "2bee0dc9-4ffe-519b-1cbd-7fbe763a6047" },
  { name: "Split", id: "d960549e-485c-e861-8d71-aa9d1aed12a2" },
  { name: "Pearl", id: "fd267378-4d1d-484f-ff52-77821ed10dc2" },
  { name: "Lotus", id: "2fe4ed3a-450a-948b-6d6b-e89a78e680a9" },
];

const STATUSES: TournamentStatus[] = ["not_started", "registration", "running", "completed", "cancelled"];
const FORMATS = ["Single elimination", "Double elimination", "Swiss + playoffs", "Round robin"];
const REGIONS = ["EU", "NA", "APAC", "LATAM"];
const MAX_TEAMS = [8, 16, 32];
const PRIZE_POOLS = [0, 500, 1000, 2500, 5000, 10000];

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

export function getPlaceholderDetails(slug: string): TournamentDetails {
  const seed = hash(slug);
  const map = pick(MAPS, seed);
  const status = pick(STATUSES, seed >> 3);
  const maxTeams = pick(MAX_TEAMS, seed >> 5);
  const teams = status === "not_started" ? 0 : status === "registration" ? (seed % maxTeams) + 1 : maxTeams;

  return {
    status,
    game: "Valorant",
    map: map.name,
    bannerUrl: `https://media.valorant-api.com/maps/${map.id}/splash.png`,
    format: pick(FORMATS, seed >> 7),
    region: pick(REGIONS, seed >> 9),
    teams,
    maxTeams,
    startsAt: new Date(Date.UTC(2026, 9, 1 + (seed % 60))),
    prizePool: pick(PRIZE_POOLS, seed >> 11),
  };
}
