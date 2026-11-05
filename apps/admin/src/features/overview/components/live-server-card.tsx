"use client";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { trpc } from "@/trpc/client";

function formatBytes(bytes: number) {
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function formatUptime(seconds: number) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return [h && `${h}h`, (h || m) && `${m}m`, `${s}s`].filter(Boolean).join(" ");
}

function statusLabel(status: string, hasData: boolean) {
  if (status === "pending") return "Live";
  if (status === "connecting") return hasData ? "Reconnecting" : "Connecting";
  if (status === "error") return "Error";
  return "Idle";
}

export function LiveServerCard() {
  const { data, status, error } = trpc.system.live.useSubscription();

  const rows = data
    ? [
        ["Server time", new Date(data.serverTime).toLocaleTimeString()],
        ["Uptime", formatUptime(data.uptimeSeconds)],
        ["Memory (RSS)", formatBytes(data.rssBytes)],
        ["Heap used", formatBytes(data.heapUsedBytes)],
        ["Event loop busy", `${data.eventLoopUtilization}%`],
        ["Live subscribers", String(data.subscribers)],
      ]
    : [];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          Server status
          <Badge variant={status === "pending" ? "default" : "secondary"}>{statusLabel(status, !!data)}</Badge>
        </CardTitle>
        <CardDescription>Pushed from the API every second over a tRPC subscription</CardDescription>
      </CardHeader>
      <CardContent className="text-sm">
        {status === "error" && <p className="text-destructive">{error?.message}</p>}
        {!data && status !== "error" && <p className="text-muted-foreground">Waiting for data…</p>}
        {data && (
          <dl data-stale={status !== "pending" || undefined} className="grid grid-cols-2 transition-opacity data-stale:opacity-50 gap-x-6 gap-y-1.5 sm:grid-cols-3">
            {rows.map(([label, value]) => (
              <div key={label}>
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="font-medium tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        )}
      </CardContent>
    </Card>
  );
}
