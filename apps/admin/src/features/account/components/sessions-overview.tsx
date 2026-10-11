"use client";

import { LaptopIcon, LogOutIcon, MonitorSmartphoneIcon, SmartphoneIcon, TabletIcon } from "lucide-react";
import { toast } from "sonner";
import { ErrorAlert } from "@/components/shared/error-alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import { getErrorMessage } from "@/trpc/errors";
import { type AccountSession, useRevokeOtherSessions, useRevokeSession, useSessions } from "../hooks/use-security";
import { type DeviceKind, describeUserAgent } from "../user-agent";

const relativeTime = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
const signedInFormat = new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric" });

const timeUnits: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 365 * 24 * 60 * 60],
  ["month", 30 * 24 * 60 * 60],
  ["day", 24 * 60 * 60],
  ["hour", 60 * 60],
  ["minute", 60],
];

function formatRelative(date: Date) {
  const seconds = (date.getTime() - Date.now()) / 1000;
  const [unit, size] = timeUnits.find(([, size]) => Math.abs(seconds) >= size) ?? ["minute", 60];
  return relativeTime.format(Math.round(seconds / size), unit);
}

const deviceIcons: Record<DeviceKind, typeof LaptopIcon> = {
  desktop: LaptopIcon,
  mobile: SmartphoneIcon,
  tablet: TabletIcon,
};

function DeviceTile({ kind, current }: { kind: DeviceKind; current?: boolean }) {
  const Icon = deviceIcons[kind];
  return (
    <span
      className={cn(
        "flex size-10 shrink-0 items-center justify-center rounded-xl [&_svg]:size-4.5",
        current ? "bg-primary/10 text-primary ring-1 ring-primary/20" : "bg-muted text-muted-foreground",
      )}
    >
      <Icon />
    </span>
  );
}

function SessionMeta({ session }: { session: AccountSession }) {
  const parts = [
    session.ipAddress,
    `Signed in ${signedInFormat.format(session.createdAt)}`,
    session.isCurrent ? null : `Last active ${formatRelative(session.updatedAt)}`,
  ].filter(Boolean);

  return (
    <span className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-muted-foreground">
      {parts.map((part, index) => (
        <span key={part} className="flex items-center gap-1.5">
          {index > 0 && <span aria-hidden className="size-0.5 rounded-full bg-muted-foreground/60" />}
          <span className={index === 0 && session.ipAddress ? "font-mono" : undefined}>{part}</span>
        </span>
      ))}
    </span>
  );
}

function CurrentSessionCard({ session }: { session: AccountSession }) {
  const device = describeUserAgent(session.userAgent);

  return (
    <Card className="relative overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-linear-to-br from-primary/10 via-transparent to-transparent"
      />
      <CardHeader className="relative">
        <CardTitle>This device</CardTitle>
        <CardDescription>The session you&apos;re using right now.</CardDescription>
      </CardHeader>
      <CardContent className="relative">
        <div className="flex items-center gap-3 sm:gap-4">
          <DeviceTile kind={device.kind} current />
          <div className="grid min-w-0 flex-1 gap-1">
            <span className="flex flex-wrap items-center gap-2">
              <span className="truncate font-medium">{device.label}</span>
              <Badge variant="success">Active now</Badge>
            </span>
            <SessionMeta session={session} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function SessionRow({ session }: { session: AccountSession }) {
  const revokeSession = useRevokeSession();
  const device = describeUserAgent(session.userAgent);

  function revoke() {
    revokeSession.mutate(session.token, {
      onSuccess: () => toast.success(`Signed out ${device.label}`),
      onError: (error) => toast.error(getErrorMessage(error, "Could not sign out that session")),
    });
  }

  return (
    <li
      className={cn(
        "flex items-center gap-3 rounded-lg px-2 py-3 transition-[background-color,opacity] hover:bg-muted/40 sm:gap-4",
        revokeSession.isPending && "opacity-60",
      )}
    >
      <DeviceTile kind={device.kind} />
      <div className="grid min-w-0 flex-1 gap-1">
        <span className="truncate text-sm font-medium">{device.label}</span>
        <SessionMeta session={session} />
      </div>
      <Button
        variant="ghost"
        size="sm"
        className="shrink-0 text-muted-foreground hover:text-destructive"
        disabled={revokeSession.isPending}
        onClick={revoke}
        aria-label={`Sign out ${device.label}`}
      >
        {revokeSession.isPending ? <Spinner /> : <LogOutIcon />}
        <span className="hidden sm:inline">Sign out</span>
      </Button>
    </li>
  );
}

function SignOutOthersDialog({ count }: { count: number }) {
  const revokeOthers = useRevokeOtherSessions();

  function revoke() {
    revokeOthers.mutate(undefined, {
      onSuccess: () => toast.success("Signed out of all other sessions"),
      onError: (error) => toast.error(getErrorMessage(error, "Could not sign out other sessions")),
    });
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger render={<Button variant="destructive" size="sm" />}>
        <LogOutIcon />
        Sign out all
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Sign out of {count === 1 ? "1 other session" : `${count} other sessions`}?</AlertDialogTitle>
          <AlertDialogDescription>
            Every session except this one will end, and those devices will need to sign in again.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction variant="destructive" disabled={revokeOthers.isPending} onClick={revoke}>
            {revokeOthers.isPending && <Spinner />}
            Sign out others
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function OtherSessionsCard({ sessions }: { sessions: AccountSession[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          Other sessions
          {sessions.length > 0 && <Badge variant="outline">{sessions.length}</Badge>}
        </CardTitle>
        <CardDescription>Sign out anything you don&apos;t recognise.</CardDescription>
        {sessions.length > 0 && (
          <CardAction>
            <SignOutOthersDialog count={sessions.length} />
          </CardAction>
        )}
      </CardHeader>
      <CardContent>
        {sessions.length > 0 ? (
          <ul className="-mx-2 grid gap-0.5">
            {sessions.map((session) => (
              <SessionRow key={session.id} session={session} />
            ))}
          </ul>
        ) : (
          <Empty className="border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <MonitorSmartphoneIcon />
              </EmptyMedia>
              <EmptyTitle>No other sessions</EmptyTitle>
              <EmptyDescription>You&apos;re only signed in on this device.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
      </CardContent>
    </Card>
  );
}

function SessionsSkeleton() {
  return (
    <div className="grid gap-6">
      <Skeleton className="h-36 rounded-xl" />
      <Skeleton className="h-56 rounded-xl" />
    </div>
  );
}

export function SessionsOverview() {
  const sessions = useSessions();

  if (sessions.isPending) {
    return <SessionsSkeleton />;
  }

  if (sessions.isError) {
    return <ErrorAlert error={sessions.error} />;
  }

  const current = sessions.data.find((session) => session.isCurrent);
  const others = sessions.data.filter((session) => !session.isCurrent);

  return (
    <div className="grid gap-6">
      {current && <CurrentSessionCard session={current} />}
      <OtherSessionsCard sessions={others} />
    </div>
  );
}
