import { randomBytes, randomUUID } from "node:crypto";
import { ObjectId } from "mongodb";
import type { AuditAction } from "@anymatch/contracts";
import { AuditEventModel, connectDb, disconnectDb, RoleModel, TournamentModel } from "@anymatch/db";
import { auth } from "../core/auth/index.js";
import { env } from "../core/config/env.js";
import { mongoClient } from "../core/db/client.js";

// Dev-only: fills the activity log with realistic, backdated events. Usage:
//   pnpm seed:activity [--count=800] [--days=90] [--clear]
// Seeded events carry a request id starting with "seed-", which is how --clear finds them.

if (env.NODE_ENV === "production") {
  console.error("Refusing to seed fake activity in production");
  process.exit(1);
}

const args = new Map(
  process.argv.slice(2).map((arg) => {
    const [key, value] = arg.replace(/^--/, "").split("=");
    return [key, value ?? "true"] as const;
  }),
);
const COUNT = Number(args.get("count") ?? 800);
const DAYS = Number(args.get("days") ?? 90);
const SEED_PREFIX = "seed-";

type Ref = { type: "user" | "role" | "tournament" | "invitation"; id: string; label: string | null };
type Person = { id: string; name: string; username: string; email: string; ip: string; userAgent: string };

const userAgents = [
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15",
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0",
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
  "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
];

const fictionalStaff = [
  ["Marta Kowalczyk", "marta"],
  ["Jonas Berg", "jberg"],
  ["Priya Natarajan", "priya"],
  ["Tomasz Wiśniewski", "tomek"],
  ["Lena Fischer", "lenaf"],
  ["Diego Alvarez", "diego"],
  ["Hana Sato", "hana"],
  ["Oskar Nowak", "oskarn"],
];

const deletedTournaments = [
  { id: new ObjectId().toHexString(), name: "Winter Clash 2025", game: "cs2" },
  { id: new ObjectId().toHexString(), name: "Spring Showdown Qualifier", game: "valorant" },
];

const rand = <T>(items: readonly T[]): T => items[Math.floor(Math.random() * items.length)]!;
const chance = (p: number) => Math.random() < p;
const between = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1));
const randomIp = () =>
  chance(0.8) ? `${rand([83, 89, 91, 178, 188, 212])}.${between(0, 255)}.${between(0, 255)}.${between(1, 254)}` : `10.0.${between(0, 9)}.${between(2, 250)}`;

function weighted<T>(entries: [T, number][]): T {
  const total = entries.reduce((sum, [, weight]) => sum + weight, 0);
  let roll = Math.random() * total;
  for (const [value, weight] of entries) {
    roll -= weight;
    if (roll <= 0) return value;
  }
  return entries[0]![0];
}

// Skews towards recent days and office hours, like real staff activity
function randomTime() {
  const daysAgo = Math.floor(Math.pow(Math.random(), 1.6) * DAYS);
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  date.setHours(chance(0.85) ? between(8, 22) : between(0, 7), between(0, 59), between(0, 59), between(0, 999));
  return date > new Date() ? new Date(Date.now() - between(1, 3600) * 1000) : date;
}

// _id must follow the timestamp because the feed pages by _id
function idFor(at: Date) {
  return new ObjectId(Math.floor(at.getTime() / 1000).toString(16).padStart(8, "0") + randomBytes(8).toString("hex"));
}

await connectDb(mongoClient);

try {
  const collection = AuditEventModel.collection;
  if (args.has("clear")) {
    const { deletedCount } = await collection.deleteMany({ "request.id": { $regex: `^${SEED_PREFIX}` } });
    console.log(`Removed ${deletedCount} seeded activity events`);
    process.exit(0);
  }

  const ctx = await auth.$context;
  const realUsers = await ctx.internalAdapter.listUsers();
  const people: Person[] = [
    ...realUsers.map((user) => {
      const extra = user as typeof user & { username?: string | null; displayUsername?: string | null };
      return {
        id: user.id,
        name: user.name,
        username: extra.displayUsername ?? extra.username ?? user.email.split("@")[0]!,
        email: user.email,
        ip: randomIp(),
        userAgent: rand(userAgents),
      };
    }),
    ...fictionalStaff.map(([name, username]) => ({
      id: new ObjectId().toHexString(),
      name: name!,
      username: username!,
      email: `${username}@anymatch.gg`,
      ip: randomIp(),
      userAgent: rand(userAgents),
    })),
  ];
  const admins = people.slice(0, Math.max(2, realUsers.length));
  const roles = (await RoleModel.find({}, "name permissions").lean()).map((role) => ({
    ref: { type: "role" as const, id: String(role._id), label: role.name },
    permissions: role.permissions,
  }));
  const tournaments = (await TournamentModel.find({}, "name game").lean()).map((tournament) => ({
    id: String(tournament._id),
    name: tournament.name,
    game: tournament.game,
  }));
  const allTournaments = [...tournaments, ...deletedTournaments];
  if (roles.length === 0 || tournaments.length === 0) {
    console.warn("Create at least one role and tournament first, so seeded events can link to them");
  }

  const userRef = (person: Person): Ref => ({ type: "user", id: person.id, label: person.name });
  const tournamentRef = (tournament: { id: string; name: string }): Ref => ({ type: "tournament", id: tournament.id, label: tournament.name });
  const actorOf = (person: Person) => ({ type: "user", id: person.id, name: person.name, username: person.username });
  const requestOf = (person: Person | null, ip?: string) => ({
    id: `${SEED_PREFIX}${randomUUID()}`,
    ip: ip ?? person?.ip ?? randomIp(),
    userAgent: person?.userAgent ?? rand(userAgents),
  });

  const events: Record<string, unknown>[] = [];
  const push = (
    at: Date,
    action: AuditAction,
    fields: { actor?: Person | null; target?: Ref | null; tournamentId?: string | null; changes?: unknown[]; meta?: Record<string, unknown>; ip?: string },
  ) => {
    const actor = fields.actor === undefined ? rand(admins) : fields.actor;
    events.push({
      _id: idFor(at),
      action,
      actor: actor ? actorOf(actor) : { type: "anonymous", id: null, name: null, username: null },
      target: fields.target ?? null,
      tournament: fields.tournamentId ? new ObjectId(fields.tournamentId) : null,
      ...(fields.changes?.length && { changes: fields.changes }),
      ...(fields.meta && { meta: fields.meta }),
      request: requestOf(actor, fields.ip),
      at,
    });
  };

  const scenarios: [(at: Date) => void, number][] = [
    [
      (at) => {
        const person = rand(people);
        push(at, "auth.sign_in", {
          actor: person,
          target: userRef(person),
          meta: { method: weighted([["username", 4], ["email", 3], ["discord", 3], ["twitch", 1], ["two-factor", 2]]) },
        });
      },
      34,
    ],
    [
      (at) => {
        const known = chance(0.7);
        const person = rand(people);
        const method = weighted([["username", 3], ["email", 2], ["discord", 1]]);
        push(at, "auth.sign_in_failed", {
          actor: null,
          target: known ? userRef(person) : null,
          meta: {
            method,
            reason:
              method === "discord" ? "signup_disabled" : method === "email" ? "INVALID_EMAIL_OR_PASSWORD" : "INVALID_USERNAME_OR_PASSWORD",
            ...(method !== "discord" && { identifier: known ? (method === "email" ? person.email : person.username) : rand(["root", "administrator", "test", "guest@mail.com"]) }),
          },
          ip: known && chance(0.6) ? person.ip : randomIp(),
        });
      },
      9,
    ],
    [
      (at) => {
        const tournament = rand(tournaments.length ? tournaments : allTournaments);
        const renamed = `${tournament.name}${rand([" — Finals", " (EU)", " Season 2", " Qualifiers"])}`;
        push(at, "tournament.updated", {
          target: tournamentRef(tournament),
          tournamentId: tournament.id,
          changes: [chance(0.5) ? { field: "name", from: tournament.name, to: renamed } : { field: "name", from: renamed, to: tournament.name }],
        });
      },
      8,
    ],
    [
      (at) => {
        const person = rand(people);
        const role = rand(roles);
        const tournament = chance(0.6) ? rand(allTournaments) : null;
        push(at, chance(0.65) ? "role.assigned" : "role.unassigned", {
          target: userRef(person),
          tournamentId: tournament?.id ?? null,
          meta: { role: role?.ref, ...(tournament && { tournament: tournamentRef(tournament) }) },
        });
      },
      9,
    ],
    [
      (at) => {
        const editable = roles.filter((candidate) => !candidate.permissions.includes("*"));
        const role = rand(editable.length ? editable : roles);
        const pool = ["users.view", "users.manage", "roles.view", "roles.manage", "tournaments.create", "tournaments.update", "tournaments.delete", "activity.view"];
        const before = role.permissions.filter((permission) => permission !== "*");
        const after = [...new Set([...before.filter(() => chance(0.75)), ...pool.filter(() => chance(0.2))])];
        const changes: unknown[] = [{ field: "permissions", from: before, to: after }];
        if (chance(0.25)) changes.push({ field: "description", from: "", to: "Match admins for a single event" });
        if (chance(0.2)) changes.push({ field: "color", from: "blue", to: rand(["green", "amber", "violet"]) });
        push(at, "role.updated", { target: role.ref, changes });
      },
      4,
    ],
    [
      (at) => {
        const [first] = rand(fictionalStaff);
        const email = `${first!.split(" ")[0]!.toLowerCase()}.${between(1, 99)}@${rand(["gmail.com", "outlook.com", "esports.org"])}`;
        const invitation: Ref = { type: "invitation", id: new ObjectId().toHexString(), label: email };
        const action = weighted<AuditAction>([["invitation.created", 5], ["invitation.resent", 2], ["invitation.link_created", 2], ["invitation.revoked", 1]]);
        const role = rand(roles);
        const tournament = chance(0.5) ? rand(tournaments) : undefined;
        push(at, action, {
          target: invitation,
          meta:
            action === "invitation.created"
              ? {
                  name: email.split("@")[0],
                  username: email.split(/[.@]/)[0],
                  roles: role ? [{ role: role.ref, ...(tournament && { tournament: tournamentRef(tournament) }) }] : [],
                  emailRequested: chance(0.7),
                }
              : undefined,
        });
      },
      7,
    ],
    [
      (at) => {
        const person = rand(people);
        push(at, "invitation.accepted", {
          actor: person,
          target: { type: "invitation", id: new ObjectId().toHexString(), label: person.email },
          meta: { user: userRef(person) },
        });
      },
      2,
    ],
    [
      (at) => {
        const person = rand(people);
        const action = weighted<AuditAction>([
          ["user.profile_updated", 4],
          ["user.email_changed", 2],
          ["user.password_reset_sent", 3],
          ["user.two_factor_disabled", 1],
          ["user.sessions_revoked", 2],
          ["user.suspended", 1],
          ["user.unsuspended", 1],
        ]);
        push(at, action, {
          target: userRef(person),
          changes:
            action === "user.profile_updated"
              ? [{ field: "name", from: person.name.split(" ")[0], to: person.name }]
              : action === "user.email_changed"
                ? [{ field: "email", from: `${person.username}@old-domain.com`, to: person.email }]
                : undefined,
          meta:
            action === "user.suspended"
              ? { reason: rand(["Left the organisation", "Suspicious sign-in activity", "Shared their account", ""]) || undefined, sessionsEnded: between(0, 4) }
              : action === "user.sessions_revoked"
                ? { count: between(0, 5) }
                : undefined,
        });
      },
      8,
    ],
    [
      (at) => {
        const person = rand(people);
        const action = weighted<AuditAction>([
          ["auth.password_changed", 3],
          ["auth.password_reset", 2],
          ["auth.two_factor_enabled", 2],
          ["auth.two_factor_disabled", 1],
          ["auth.sessions_revoked", 2],
        ]);
        push(at, action, {
          actor: person,
          target: userRef(person),
          meta: action === "auth.sessions_revoked" ? { scope: rand(["revoke-other-sessions", "revoke-session"]) } : undefined,
        });
      },
      6,
    ],
    [
      (at) => {
        const tournament = rand(allTournaments);
        const created = !deletedTournaments.includes(tournament as (typeof deletedTournaments)[number]) || chance(0.5);
        push(at, created ? "tournament.created" : "tournament.deleted", {
          target: tournamentRef(tournament),
          tournamentId: tournament.id,
          meta: created ? { game: tournament.game } : { game: tournament.game, roleAssignmentsRemoved: between(0, 6) },
        });
      },
      2,
    ],
    [
      (at) => {
        const role = rand(roles);
        push(at, rand<AuditAction>(["role.created", "role.created", "role.deleted"]), {
          target: role.ref,
          meta: { permissions: role.permissions },
        });
      },
      1,
    ],
  ];

  while (events.length < COUNT) {
    weighted(scenarios)(randomTime());
  }

  // A couple of brute-force bursts: many failures from one address within minutes, sometimes ending in a sign-in
  for (let burst = 0; burst < 3; burst++) {
    const victim = rand(admins);
    const ip = `${rand([45, 103, 185])}.${between(0, 255)}.${between(0, 255)}.${between(1, 254)}`;
    const start = randomTime();
    const attempts = between(8, 18);
    for (let attempt = 0; attempt < attempts; attempt++) {
      push(new Date(start.getTime() + attempt * between(4, 40) * 1000), "auth.sign_in_failed", {
        actor: null,
        target: userRef(victim),
        meta: { method: "username", reason: "INVALID_USERNAME_OR_PASSWORD", identifier: victim.username },
        ip,
      });
    }
  }

  events.sort((a, b) => (a.at as Date).getTime() - (b.at as Date).getTime());
  await collection.insertMany(events);

  const counts = new Map<string, number>();
  for (const event of events) counts.set(event.action as string, (counts.get(event.action as string) ?? 0) + 1);
  console.log(`Inserted ${events.length} activity events over the last ${DAYS} days`);
  console.table([...counts].sort((a, b) => b[1] - a[1]).map(([action, count]) => ({ action, count })));
} finally {
  await disconnectDb();
}
