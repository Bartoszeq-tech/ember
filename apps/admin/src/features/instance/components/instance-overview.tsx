"use client";

import { useState } from "react";
import Link from "next/link";
import { HistoryIcon, type LucideIcon, TrophyIcon, TriangleAlertIcon, UsersIcon } from "lucide-react";
import { ErrorAlert } from "@/components/shared/error-alert";
import { Sparkline } from "@/components/shared/sparkline";
import { Badge } from "@/components/ui/badge";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { trpc } from "@/trpc/client";
import type { RouterOutputs } from "@/trpc/types";

type Overview = RouterOutputs["instance"]["overview"];
type Sample = { cpuPercent: number; rssBytes: number; dbLatencyMs: number | null };

const HISTORY_SIZE = 60;
const numberFormat = new Intl.NumberFormat("en");

function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  if (bytes < 1024 ** 3) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
}

function formatUptime(seconds: number) {
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (d) return `${d}d ${h}h`;
  if (h) return `${h}h ${m}m`;
  return `${m}m ${seconds % 60}s`;
}

const plural = (count: number, word: string) => `${numberFormat.format(count)} ${word}${count === 1 ? "" : "s"}`;

function StatTile({
  icon: Icon,
  label,
  value,
  detail,
  href,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  detail: string;
  href?: string;
}) {
  const body = (
    <>
      <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Icon className="size-3.5" />
        {label}
      </span>
      <span className="font-heading text-2xl font-semibold tabular-nums">{value}</span>
      <span className="text-xs text-muted-foreground">{detail}</span>
    </>
  );
  const className = "grid gap-1 rounded-xl bg-card p-4 text-card-foreground ring-1 ring-foreground/10";

  return href ? (
    <Link
      href={href}
      className={cn(
        className,
        "transition-shadow outline-none hover:ring-foreground/20 focus-visible:ring-3 focus-visible:ring-ring/50",
      )}
    >
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}

function StatTiles({ overview }: { overview: Overview }) {
  const { tournaments, games, users, activity } = overview;
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <StatTile
        icon={TrophyIcon}
        label="Tournaments"
        value={numberFormat.format(tournaments.total)}
        detail={`${games.enabled} of ${games.total} games enabled`}
        href="/tournaments"
      />
      <StatTile
        icon={UsersIcon}
        label="Users"
        value={numberFormat.format(users.total)}
        detail={users.suspended ? `${users.suspended} suspended` : `${plural(users.activeSessions, "active session")}`}
        href="/users"
      />
      <StatTile
        icon={HistoryIcon}
        label="Activity"
        value={numberFormat.format(activity.lastWeek)}
        detail="events in the last 7 days"
        href="/activity"
      />
    </div>
  );
}

const metricColumn = "grid content-start gap-3 py-5 first:pt-0 last:pb-0 sm:px-6 sm:py-0 sm:first:pl-0 sm:last:pr-0";
const metricGrid = "grid divide-y sm:grid-cols-3 sm:divide-x sm:divide-y-0";

function Metric({ label, value, children }: { label: string; value: string; children: React.ReactNode }) {
  return (
    <div className={metricColumn}>
      <div className="grid gap-1">
        <span className="text-xs text-muted-foreground">{label}</span>
        <span className="font-heading text-2xl font-semibold whitespace-nowrap tabular-nums">{value}</span>
      </div>
      {children}
    </div>
  );
}

const ago = (history: unknown[], index: number) => {
  const seconds = history.length - 1 - index;
  return seconds === 0 ? "now" : `${seconds}s ago`;
};

function ServerHealthCard() {
  const [history, setHistory] = useState<Sample[]>([]);
  const live = trpc.system.live.useSubscription(undefined, {
    onData: (sample) => setHistory((previous) => [...previous.slice(1 - HISTORY_SIZE), sample]),
  });
  const latest = live.data;
  const connected = live.status === "pending";

  const status = connected
    ? { label: "Live", variant: "success" as const }
    : live.status === "error"
      ? { label: "Offline", variant: "destructive" as const }
      : { label: latest ? "Reconnecting" : "Connecting", variant: "secondary" as const };

  const formatMs = (value: number | null) => (value === null ? "—" : `${value} ms`);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          Server
          <Badge variant={status.variant}>
            {connected && <span className="size-1.5 animate-pulse rounded-full bg-current" />}
            {status.label}
          </Badge>
        </CardTitle>
        <CardDescription>Live health of the API process</CardDescription>
        {latest && (
          <CardAction className="grid justify-items-end gap-0.5">
            <span className="text-xs text-muted-foreground">Uptime</span>
            <span className="text-sm font-semibold tabular-nums">{formatUptime(latest.uptimeSeconds)}</span>
          </CardAction>
        )}
      </CardHeader>
      <CardContent>
        {live.status === "error" && !latest && <ErrorAlert error={live.error} />}
        {!latest && live.status !== "error" && (
          <div className={metricGrid}>
            {Array.from({ length: 3 }, (_, index) => (
              <div key={index} className={metricColumn}>
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-7 w-16" />
                <Skeleton className="h-12 w-full" />
              </div>
            ))}
          </div>
        )}
        {latest && (
          <div
            data-stale={!connected || undefined}
            className={cn(metricGrid, "transition-opacity data-stale:opacity-50")}
          >
            <Metric label="CPU" value={`${latest.cpuPercent}%`}>
              <Sparkline
                values={history.map((sample) => sample.cpuPercent)}
                capacity={HISTORY_SIZE}
                minSpan={10}
                className="h-12"
                describe={(value, index) => `${value}% · ${ago(history, index)}`}
              />
            </Metric>
            <Metric label="Memory" value={formatBytes(latest.rssBytes)}>
              <Sparkline
                values={history.map((sample) => sample.rssBytes)}
                capacity={HISTORY_SIZE}
                scale="range"
                minSpan={16 * 1024 * 1024}
                className="h-12"
                describe={(value, index) => `${formatBytes(value)} · ${ago(history, index)}`}
              />
            </Metric>
            <Metric label="Database latency" value={formatMs(latest.dbLatencyMs)}>
              <Sparkline
                values={history.map((sample) => sample.dbLatencyMs ?? 0)}
                capacity={HISTORY_SIZE}
                minSpan={5}
                className="h-12"
                describe={(value, index) => `${formatMs(history[index].dbLatencyMs)} · ${ago(history, index)}`}
              />
            </Metric>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function DetailRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-10 items-center justify-between gap-4 py-2 first:pt-0 last:pb-0">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="flex min-w-0 flex-wrap items-center justify-end gap-1.5 text-right text-sm">{children}</dd>
    </div>
  );
}

const signInLabels: Record<string, string> = { password: "Password", discord: "Discord", twitch: "Twitch" };

function ConfigurationCard({ system, uploads }: { system: Overview["system"]; uploads: Overview["uploads"] }) {
  const production = system.environment === "production";
  return (
    <Card>
      <CardHeader>
        <CardTitle>Configuration</CardTitle>
        <CardDescription>Set through environment variables when the server starts.</CardDescription>
      </CardHeader>
      <CardContent>
        <dl className="divide-y">
          <DetailRow label="Version">
            <span className="font-mono text-xs">
              {system.version ?? "unknown"}
              {system.commit && <span className="text-muted-foreground"> ({system.commit.slice(0, 7)})</span>}
            </span>
          </DetailRow>
          <DetailRow label="Environment">
            <Badge variant={production ? "success" : "secondary"} className="capitalize">
              {system.environment}
            </Badge>
          </DetailRow>
          <DetailRow label="File storage">
            {system.storageDriver === "s3" ? "S3-compatible" : "Local disk"}
            <span className="text-muted-foreground">
              · {plural(uploads.count, "file")}, {formatBytes(uploads.bytes)}
            </span>
          </DetailRow>
          <DetailRow label="Email">
            {system.emailTransport === "resend" ? (
              "Resend"
            ) : (
              <>
                {production && (
                  <Badge variant="warning">
                    <TriangleAlertIcon />
                    Not delivered
                  </Badge>
                )}
                Console log
              </>
            )}
          </DetailRow>
          <DetailRow label="Sign-in">
            {system.signInMethods.map((method) => (
              <Badge key={method} variant="outline">
                {signInLabels[method] ?? method}
              </Badge>
            ))}
          </DetailRow>
        </dl>
      </CardContent>
    </Card>
  );
}

function AccessCard({ overview }: { overview: Overview }) {
  const { users, invitations, roles } = overview;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Access</CardTitle>
        <CardDescription>Who can get into this instance.</CardDescription>
        <CardAction>
          <Link href="/users" className="text-xs text-muted-foreground transition-colors hover:text-foreground">
            Manage users
          </Link>
        </CardAction>
      </CardHeader>
      <CardContent>
        <dl className="divide-y">
          <DetailRow label="Active sessions">{numberFormat.format(users.activeSessions)}</DetailRow>
          <DetailRow label="Pending invitations">
            {invitations.pending ? (
              <Link href="/users/invitations" className="transition-colors hover:text-foreground">
                {numberFormat.format(invitations.pending)}
              </Link>
            ) : (
              <span className="text-muted-foreground">None</span>
            )}
          </DetailRow>
          <DetailRow label="Roles">{numberFormat.format(roles.total)}</DetailRow>
          <DetailRow label="Suspended users">
            {users.suspended ? (
              numberFormat.format(users.suspended)
            ) : (
              <span className="text-muted-foreground">None</span>
            )}
          </DetailRow>
          <DetailRow label="Two-factor enabled">
            <span className="tabular-nums">
              {users.twoFactor} of {plural(users.total, "user")}
            </span>
          </DetailRow>
        </dl>
      </CardContent>
    </Card>
  );
}

function OverviewSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {Array.from({ length: 3 }, (_, index) => (
        <Skeleton key={index} className="h-24 rounded-xl" />
      ))}
    </div>
  );
}

export function InstanceOverview() {
  const overview = trpc.instance.overview.useQuery(undefined, { refetchInterval: 60_000 });

  return (
    <>
      {overview.error ? (
        <ErrorAlert error={overview.error} />
      ) : overview.isPending ? (
        <OverviewSkeleton />
      ) : (
        <StatTiles overview={overview.data} />
      )}
      <ServerHealthCard />
      {overview.data && (
        <div className="grid gap-6 xl:grid-cols-2">
          <AccessCard overview={overview.data} />
          <ConfigurationCard system={overview.data.system} uploads={overview.data.uploads} />
        </div>
      )}
    </>
  );
}
