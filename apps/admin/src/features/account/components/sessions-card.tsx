"use client";

import { MonitorIcon, SmartphoneIcon } from "lucide-react";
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
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { getErrorMessage } from "@/trpc/errors";
import { type AccountSession, useRevokeOtherSessions, useRevokeSession, useSessions } from "../hooks/use-security";
import { describeUserAgent } from "../user-agent";

const relativeTime = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

const timeUnits: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 365 * 24 * 60 * 60],
  ["month", 30 * 24 * 60 * 60],
  ["day", 24 * 60 * 60],
  ["hour", 60 * 60],
  ["minute", 60],
];

function formatLastActive(date: Date) {
  const seconds = (date.getTime() - Date.now()) / 1000;
  const [unit, size] = timeUnits.find(([, size]) => Math.abs(seconds) >= size) ?? ["minute", 60];
  return relativeTime.format(Math.round(seconds / size), unit);
}

function SessionRow({ session }: { session: AccountSession }) {
  const revokeSession = useRevokeSession();
  const device = describeUserAgent(session.userAgent);
  const DeviceIcon = device.mobile ? SmartphoneIcon : MonitorIcon;
  const activity = session.isCurrent ? "Active now" : `Last active ${formatLastActive(session.updatedAt)}`;

  function revoke() {
    revokeSession.mutate(session.token, {
      onSuccess: () => toast.success(`Signed out ${device.label}`),
      onError: (error) => toast.error(getErrorMessage(error, "Could not sign out that session")),
    });
  }

  return (
    <li className="flex items-center gap-3 py-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted [&_svg]:size-4">
        <DeviceIcon />
      </span>
      <div className="grid min-w-0 flex-1 gap-0.5">
        <span className="flex items-center gap-2 text-sm font-medium">
          <span className="truncate">{device.label}</span>
          {session.isCurrent && <Badge variant="secondary">This device</Badge>}
        </span>
        <span className="truncate text-xs text-muted-foreground">
          {session.ipAddress ? `${session.ipAddress} · ${activity}` : activity}
        </span>
      </div>
      {!session.isCurrent && (
        <Button variant="ghost" size="sm" disabled={revokeSession.isPending} onClick={revoke}>
          {revokeSession.isPending && <Spinner />}
          Sign out
        </Button>
      )}
    </li>
  );
}

function SignOutOthersDialog() {
  const revokeOthers = useRevokeOtherSessions();

  function revoke() {
    revokeOthers.mutate(undefined, {
      onSuccess: () => toast.success("Signed out of all other devices"),
      onError: (error) => toast.error(getErrorMessage(error, "Could not sign out other devices")),
    });
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger render={<Button variant="outline" size="sm" />}>Sign out others</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Sign out of other devices?</AlertDialogTitle>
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

function SessionList() {
  const sessions = useSessions();

  if (sessions.isPending) {
    return (
      <div className="grid gap-3">
        <Skeleton className="h-12" />
        <Skeleton className="h-12" />
      </div>
    );
  }

  if (sessions.isError) {
    return <ErrorAlert error={sessions.error} />;
  }

  return (
    <ul className="divide-y">
      {sessions.data.map((session) => (
        <SessionRow key={session.id} session={session} />
      ))}
    </ul>
  );
}

export function SessionsCard() {
  // Shares the cached query with SessionList, so this doesn't refetch
  const { data: sessions } = useSessions();
  const hasOtherSessions = sessions?.some((session) => !session.isCurrent) ?? false;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Active sessions</CardTitle>
        <CardDescription>Devices currently signed in to your account.</CardDescription>
        {hasOtherSessions && (
          <CardAction>
            <SignOutOthersDialog />
          </CardAction>
        )}
      </CardHeader>
      <CardContent>
        <SessionList />
      </CardContent>
    </Card>
  );
}
