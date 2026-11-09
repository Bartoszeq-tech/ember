"use client";

import { useState } from "react";
import { BotIcon, ChevronDownIcon, UserRoundIcon } from "lucide-react";
import { UserBadge } from "@/components/shared/user-badge";
import { Badge } from "@/components/ui/badge";
import { describeUserAgent } from "@/features/account/user-agent";
import { GameIcon } from "@/features/games/components/game-icon";
import { useGame } from "@/features/games/hooks/use-game";
import { cn } from "@/lib/utils";
import {
  clockTime,
  describeFailure,
  formatValue,
  fullFormat,
  isEntityRef,
  listValues,
  timeLabel,
  type ActivityEvent,
  type ActivityRun,
  type EntityRef,
} from "../format";
import { actionIcons, toneClasses } from "../icons";
import {
  EntityChip,
  RoleChip,
  TournamentChip,
  useEntityHref,
} from "./activity-entities";
import {
  actionNames,
  actionPhrases,
  fieldLabels,
  imageFields,
  metaLabels,
  selfActions,
  signInMethods,
} from "../labels";

const INLINE_META = new Set([
  "role",
  "tournament",
  "roles",
  "user",
  "method",
  "reason",
]);

function ActionIcon({ action }: { action: ActivityEvent["action"] }) {
  const { icon: Icon, tone } = actionIcons[action] ?? {
    icon: BotIcon,
    tone: "slate" as const,
  };
  return (
    <span
      title={actionNames[action] ?? action}
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset",
        toneClasses[tone],
      )}
    >
      <Icon className="size-4" />
    </span>
  );
}

type PersonRef = {
  id: string | null;
  name: string | null;
  username?: string | null;
  image?: string | null;
  email?: string | null;
  exists?: boolean;
};

function Person({ person }: { person: PersonRef }) {
  const href = useEntityHref()({
    type: "user",
    id: person.id,
    label: person.name,
  });
  const exists = person.exists !== false;
  return (
    <span className="flex min-w-0" onClick={(event) => event.stopPropagation()}>
      <UserBadge
        user={{
          name: person.name ?? "Unknown user",
          username: person.username,
          image: person.image,
          email: person.email,
        }}
        href={exists ? href : null}
        note={exists ? undefined : "This account no longer exists"}
        className="gap-2 pr-3 pl-1.5"
      />
    </span>
  );
}

function Nobody({ type }: { type: ActivityEvent["actor"]["type"] }) {
  const Icon = type === "system" ? BotIcon : UserRoundIcon;
  return (
    <span className="flex h-6 items-center gap-2 rounded-md bg-secondary pr-3 pl-1.5 text-xs font-medium text-muted-foreground">
      <Icon className="size-3.5" />
      {type === "system" ? "System" : "Someone"}
    </span>
  );
}

const Muted = ({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) => (
  <span className={cn("text-muted-foreground", className)}>{children}</span>
);

function Sentence({
  event,
  count,
  showTournament,
}: {
  event: ActivityEvent;
  count: number;
  showTournament: boolean;
}) {
  const { actor, target, tournament, meta } = event;
  const failed = event.action === "auth.sign_in_failed";
  const showTarget =
    target &&
    !selfActions.has(event.action) &&
    event.action !== "invitation.accepted";
  const method =
    typeof meta.method === "string"
      ? (signInMethods[meta.method] ?? meta.method)
      : null;
  const failure = failed ? describeFailure(meta.reason) : null;

  return (
    <div className="flex min-h-8 min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-sm">
      {actor.type === "user" ? (
        <Person person={actor} />
      ) : (
        <Nobody type={actor.type} />
      )}
      <Muted className={cn(failed && "text-destructive/80")}>
        {failed && target
          ? "failed to sign in as"
          : (actionPhrases[event.action] ?? event.action)}
      </Muted>
      {!target && event.action.startsWith("instance.game_") && typeof meta.game === "string" && (
        <GameName gameId={meta.game} />
      )}
      {(showTarget || (failed && target)) &&
        target &&
        (target.type === "user" ? (
          <Person person={{ ...target, name: target.label }} />
        ) : (
          <EntityChip
            entity={target}
            game={typeof meta.game === "string" ? meta.game : null}
          />
        ))}
      {showTournament && tournament && target?.type !== "tournament" && (
        <>
          <Muted>in</Muted>
          <TournamentChip
            tournament={{
              type: "tournament",
              id: tournament.id,
              label: tournament.name,
            }}
          />
        </>
      )}
      {failed && !target && typeof meta.identifier === "string" && (
        <>
          <Muted>as</Muted>
          <span className="font-medium">“{meta.identifier}”</span>
        </>
      )}
      {method && !failed && <Muted>with {method}</Muted>}
      {failure && <Muted>· {failure}</Muted>}
      {count > 1 && (
        <Badge
          variant={failed ? "destructive" : "secondary"}
          className="tabular-nums"
        >
          ×{count}
        </Badge>
      )}
    </div>
  );
}

function GameName({ gameId }: { gameId: string }) {
  const game = useGame(gameId);
  return (
    <span className="inline-flex items-center gap-1.5 font-medium">
      {game && <GameIcon game={game} className="size-4" />}
      {game?.name ?? gameId}
    </span>
  );
}

function ChangeLine({ change }: { change: ActivityEvent["changes"][number] }) {
  const label = fieldLabels[change.field] ?? change.field;

  if (imageFields.has(change.field)) {
    const verb = !change.from ? "uploaded" : !change.to ? "removed" : "replaced";
    return (
      <li className="break-words">
        <span className="text-muted-foreground">{label}:</span> {verb}
      </li>
    );
  }

  if (Array.isArray(change.from) && Array.isArray(change.to)) {
    const before = new Set(change.from.map(String));
    const after = new Set(change.to.map(String));
    const added = [...after].filter((value) => !before.has(value));
    const removed = [...before].filter((value) => !after.has(value));
    return (
      <li className="break-words">
        <span className="text-muted-foreground">{label}:</span>
        {added.length > 0 && (
          <span className="text-success"> +{listValues(added)}</span>
        )}
        {removed.length > 0 && (
          <span className="text-destructive/80"> −{listValues(removed)}</span>
        )}
      </li>
    );
  }

  return (
    <li className="break-words">
      <span className="text-muted-foreground">{label}:</span>{" "}
      <span className="text-muted-foreground line-through decoration-muted-foreground/50">
        {formatValue(change.from)}
      </span>
      <span className="text-muted-foreground"> → </span>
      {formatValue(change.to)}
    </li>
  );
}

type RoleEntry = {
  role: EntityRef;
  tournament: EntityRef | null;
  instance: boolean;
};

function roleEntries(
  event: ActivityEvent,
  showTournament: boolean,
): RoleEntry[] {
  const { role, tournament, roles } = event.meta;
  const entries: RoleEntry[] = [];

  if (isEntityRef(role)) {
    const inSentence = showTournament && !!event.tournament;
    entries.push({
      role,
      tournament: isEntityRef(tournament) && !inSentence ? tournament : null,
      instance: false,
    });
  }
  if (Array.isArray(roles)) {
    for (const entry of roles as { role?: unknown; tournament?: unknown }[]) {
      if (isEntityRef(entry.role)) {
        const scope = isEntityRef(entry.tournament) ? entry.tournament : null;
        entries.push({ role: entry.role, tournament: scope, instance: !scope });
      }
    }
  }
  return entries;
}

function RoleBadges({ entries }: { entries: RoleEntry[] }) {
  if (!entries.length) return null;

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
      {entries.map(({ role, tournament, instance }, index) => (
        <span
          key={index}
          className="flex min-w-0 flex-wrap items-center gap-2 text-sm"
        >
          <RoleChip role={role} />
          {tournament && (
            <>
              <span className="text-muted-foreground">in</span>
              <TournamentChip tournament={tournament} />
            </>
          )}
          {instance && (
            <span className="text-xs text-muted-foreground">Instance-wide</span>
          )}
        </span>
      ))}
    </div>
  );
}

function DetailItem({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </>
  );
}

function EventDetails({ event }: { event: ActivityEvent }) {
  const device = event.request?.userAgent
    ? describeUserAgent(event.request.userAgent)
    : null;
  const extraMeta = Object.entries(event.meta).filter(
    ([key, value]) =>
      !INLINE_META.has(key) &&
      value !== null &&
      value !== undefined &&
      typeof value !== "object",
  );

  return (
    <dl className="grid grid-cols-[8rem_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-xs">
      <DetailItem label="When">
        {fullFormat.format(new Date(event.at))}
      </DetailItem>
      {event.actor.username && (
        <DetailItem label="Username">@{event.actor.username}</DetailItem>
      )}
      {extraMeta.map(([key, value]) => (
        <DetailItem key={key} label={metaLabels[key] ?? key}>
          {formatValue(value)}
        </DetailItem>
      ))}
      {device && (
        <DetailItem label="Device">
          <span title={event.request?.userAgent ?? undefined}>
            {device.label}
          </span>
        </DetailItem>
      )}
      {event.request?.ip && (
        <DetailItem label="IP address">{event.request.ip}</DetailItem>
      )}
      {event.request?.id && (
        <DetailItem label="Request ID">
          <code className="font-mono text-[0.7rem] text-muted-foreground">
            {event.request.id}
          </code>
        </DetailItem>
      )}
      <DetailItem label="Event">
        <code className="font-mono text-[0.7rem] text-muted-foreground">
          {event.action}
        </code>
      </DetailItem>
    </dl>
  );
}

function RunOccurrences({ events }: { events: ActivityEvent[] }) {
  return (
    <ul className="grid gap-1 text-xs">
      {events.map((event) => {
        const device = event.request?.userAgent
          ? describeUserAgent(event.request.userAgent).label
          : null;
        return (
          <li
            key={event.id}
            className="flex flex-wrap gap-x-3 text-muted-foreground"
          >
            <time
              dateTime={event.at}
              title={fullFormat.format(new Date(event.at))}
              className="w-12 text-foreground tabular-nums"
            >
              {clockTime(new Date(event.at))}
            </time>
            {[device, event.request?.ip, describeFailure(event.meta.reason)]
              .filter(Boolean)
              .join(" · ")}
          </li>
        );
      })}
    </ul>
  );
}

export function ActivityRunRow({
  run,
  showTournament,
}: {
  run: ActivityRun;
  showTournament: boolean;
}) {
  const [open, setOpen] = useState(false);
  const latest = run.events[0]!;
  const earliest = run.events.at(-1)!;
  const isRun = run.events.length > 1;
  const at = new Date(latest.at);
  const detailsId = `activity-${run.key}`;
  const roles = roleEntries(latest, showTournament);
  const hasBody = open && (latest.changes.length > 0 || roles.length > 0);

  return (
    <li
      className={cn(
        "relative transition-colors before:absolute before:inset-y-0 before:left-9 before:w-px before:-translate-x-1/2 before:bg-border first:before:top-7 last:before:bottom-auto last:before:h-7 only:before:hidden",
        open ? "bg-muted/30" : "hover:bg-muted/30",
      )}
    >
      <div
        className={cn(
          "flex cursor-pointer gap-3 px-5 py-3",
          hasBody ? "items-start" : "items-center",
        )}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="relative z-1 shrink-0 rounded-lg bg-card">
          <ActionIcon action={latest.action} />
        </span>
        <div className="grid min-w-0 flex-1 gap-1.5">
          <Sentence
            event={latest}
            count={run.events.length}
            showTournament={showTournament}
          />
          {open && latest.changes.length > 0 && (
            <ul className="grid gap-0.5 text-sm">
              {latest.changes.map((change) => (
                <ChangeLine key={change.field} change={change} />
              ))}
            </ul>
          )}
          {open && <RoleBadges entries={roles} />}
        </div>
        <div
          className={cn("flex shrink-0 items-center gap-2", hasBody && "h-8")}
        >
          <time
            dateTime={latest.at}
            title={fullFormat.format(at)}
            className="text-xs whitespace-nowrap text-muted-foreground tabular-nums"
          >
            {isRun
              ? `${clockTime(new Date(earliest.at))}–${clockTime(at)}`
              : timeLabel(at)}
          </time>
          <button
            type="button"
            aria-expanded={open}
            aria-controls={detailsId}
            aria-label={open ? "Hide details" : "Show details"}
            onClick={(event) => {
              event.stopPropagation();
              setOpen((value) => !value);
            }}
            className="flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <ChevronDownIcon
              className={cn(
                "size-4 transition-transform",
                open && "rotate-180",
              )}
            />
          </button>
        </div>
      </div>
      {open && (
        <div
          id={detailsId}
          className="pr-5 pb-4 pl-16"
          onClick={(event) => event.stopPropagation()}
        >
          <div className="rounded-lg border bg-card p-3">
            {isRun ? (
              <RunOccurrences events={run.events} />
            ) : (
              <EventDetails event={latest} />
            )}
          </div>
        </div>
      )}
    </li>
  );
}
