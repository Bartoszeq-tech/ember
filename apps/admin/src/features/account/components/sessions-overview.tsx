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
import { formatRelative } from "@/lib/format";
import { cn } from "@/lib/utils";
import { getErrorMessage } from "@/trpc/errors";
import { type AccountSession, useRevokeOtherSessions, useRevokeSession, useSessions } from "../hooks/use-security";
import { type DeviceKind, describeUserAgent } from "../user-agent";

const signedInFormat = new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric" });

const deviceIcons: Record<DeviceKind, typeof LaptopIcon> = {
  desktop: LaptopIcon,
  mobile: SmartphoneIcon,
  tablet: TabletIcon,
};

function DeviceTile({ kind }: { kind: DeviceKind }) {
  const Icon = deviceIcons[kind];
  return (
    <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border bg-muted/40 text-muted-foreground [&_svg]:size-4.5">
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
  const details = [
    { label: "Browser", value: device.browser ?? "Unknown" },
    { label: "System", value: device.system ?? "Unknown" },
    { label: "IP address", value: session.ipAddress ?? "Unknown", mono: Boolean(session.ipAddress) },
    { label: "Signed in", value: signedInFormat.format(session.createdAt) },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>This device</CardTitle>
        <CardDescription>The session you&apos;re using right now.</CardDescription>
        <CardAction>
          <Badge variant="success" className="gap-1.5">
            <span aria-hidden className="size-1.5 rounded-full bg-success" />
            Current session
          </Badge>
        </CardAction>
      </CardHeader>
      <CardContent>
        <dl className="grid grid-cols-2 overflow-hidden rounded-lg border sm:grid-cols-4">
          {details.map(({ label, value, mono }) => (
            <div
              key={label}
              className="grid gap-1 border-b px-4 py-3 odd:border-r sm:border-b-0 sm:border-r sm:last:border-r-0 [&:nth-last-child(-n+2)]:border-b-0"
            >
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className={cn("truncate text-sm font-medium", mono && "font-mono")}>{value}</dd>
            </div>
          ))}
        </dl>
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
