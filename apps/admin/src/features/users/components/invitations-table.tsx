"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { ColumnDef } from "@tanstack/react-table";
import { LinkIcon, MailIcon, MailPlusIcon, MoreHorizontalIcon, UserPlusIcon, XIcon } from "lucide-react";
import { toast } from "sonner";
import { DataTable, DataTableSortHeader } from "@/components/shared/data-table";
import { ErrorAlert } from "@/components/shared/error-alert";
import { UserBadge } from "@/components/shared/user-badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Spinner } from "@/components/ui/spinner";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { invitationsPath, inviteUserPath } from "@/config/navigation";
import { usePermission } from "@/features/access/hooks/use-permissions";
import { formatRelative } from "@/lib/format";
import { getErrorMessage } from "@/trpc/errors";
import { trpc } from "@/trpc/client";
import type { Invitation } from "@/trpc/types";
import { InvitationLinkDialog } from "./invitation-link-dialog";

export function InviteUserButton() {
  const { allowed } = usePermission("users.manage");

  if (!allowed) {
    return null;
  }

  return (
    <Button nativeButton={false} render={<Link href={inviteUserPath} />}>
      <UserPlusIcon />
      Invite user
    </Button>
  );
}

export function InvitationsButton() {
  const invitations = trpc.invitations.list.useQuery();
  const count = invitations.data?.length ?? 0;

  return (
    <Button variant="outline" nativeButton={false} render={<Link href={invitationsPath} />}>
      <MailIcon />
      Invitations
      {count > 0 && <Badge variant="secondary">{count}</Badge>}
    </Button>
  );
}

type InvitationActionsProps = {
  invitation: Invitation;
  onLink: (url: string) => void;
  onRevoke: (invitation: Invitation) => void;
};

function InvitationActions({ invitation, onLink, onRevoke }: InvitationActionsProps) {
  const utils = trpc.useUtils();
  const resend = trpc.invitations.resend.useMutation({
    onSuccess: async () => {
      await utils.invitations.list.invalidate();
      toast.success(`Invitation resent to ${invitation.email}`);
    },
    onError: (error) => toast.error(getErrorMessage(error, "Could not resend the invitation")),
  });
  const createLink = trpc.invitations.createLink.useMutation({
    onSuccess: async ({ url }) => {
      await utils.invitations.list.invalidate();
      onLink(url);
    },
    onError: (error) => toast.error(getErrorMessage(error, "Could not create a link")),
  });
  const busy = resend.isPending || createLink.isPending;

  return (
    <div className="flex justify-end">
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button variant="ghost" size="icon-sm" aria-label={`Actions for ${invitation.email}`} disabled={busy} />}
        >
          {busy ? <Spinner /> : <MoreHorizontalIcon />}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem onClick={() => resend.mutate({ id: invitation.id })}>
            <MailIcon /> Resend email
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => createLink.mutate({ id: invitation.id })}>
            <LinkIcon /> Get new link
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onClick={() => onRevoke(invitation)}>
            <XIcon /> Cancel invitation
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

const dateFormat = new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric" });

const timestamp = (date: string | null) => (date ? new Date(date).getTime() : 0);

function buildColumns(
  canManage: boolean,
  onLink: (url: string) => void,
  onRevoke: (invitation: Invitation) => void,
): ColumnDef<Invitation>[] {
  const columns: ColumnDef<Invitation>[] = [
    {
      id: "invitee",
      accessorFn: (invitation) => `${invitation.email} ${invitation.username}`,
      sortingFn: (a, b) => a.original.username.localeCompare(b.original.username),
      header: ({ column }) => <DataTableSortHeader column={column} title="Invitee" />,
      cell: ({ row }) => {
        const invitation = row.original;
        return (
          <div className="grid leading-tight">
            <span className="font-medium">{invitation.username}</span>
            <span className="text-xs text-muted-foreground">{invitation.email}</span>
          </div>
        );
      },
    },
    {
      id: "status",
      accessorFn: (invitation) => (invitation.expired ? "Expired" : "Pending"),
      sortingFn: (a, b) => new Date(a.original.expiresAt).getTime() - new Date(b.original.expiresAt).getTime(),
      header: ({ column }) => <DataTableSortHeader column={column} title="Status" />,
      cell: ({ row }) => {
        const invitation = row.original;
        const expiresAt = formatRelative(new Date(invitation.expiresAt));
        return (
          <Tooltip>
            <TooltipTrigger
              render={<span tabIndex={0} />}
              className="inline-flex rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {invitation.expired ? <Badge variant="destructive">Expired</Badge> : <Badge variant="warning">Pending</Badge>}
            </TooltipTrigger>
            <TooltipContent>{invitation.expired ? `Expired ${expiresAt}` : `Expires ${expiresAt}`}</TooltipContent>
          </Tooltip>
        );
      },
    },
    {
      id: "invitedBy",
      accessorFn: (invitation) => invitation.invitedBy.name,
      header: ({ column }) => <DataTableSortHeader column={column} title="Invited by" />,
      cell: ({ row }) => <UserBadge userId={row.original.invitedBy.id} />,
    },
    {
      id: "invitedAt",
      accessorFn: (invitation) => dateFormat.format(new Date(invitation.createdAt)),
      sortingFn: (a, b) => timestamp(a.original.createdAt) - timestamp(b.original.createdAt),
      header: ({ column }) => <DataTableSortHeader column={column} title="Invited" />,
      cell: ({ row }) => <span className="text-sm">{dateFormat.format(new Date(row.original.createdAt))}</span>,
    },
    {
      id: "lastSent",
      accessorFn: (invitation) => (invitation.lastSentAt ? "" : "Link only"),
      sortingFn: (a, b) => timestamp(a.original.lastSentAt) - timestamp(b.original.lastSentAt),
      header: ({ column }) => <DataTableSortHeader column={column} title="Last sent" />,
      cell: ({ row }) => {
        const { lastSentAt } = row.original;
        return lastSentAt ? (
          <span className="text-sm">{formatRelative(new Date(lastSentAt))}</span>
        ) : (
          <span className="text-sm text-muted-foreground">Link only</span>
        );
      },
    },
  ];

  if (canManage) {
    columns.push({
      id: "actions",
      header: () => <span className="sr-only">Actions</span>,
      enableSorting: false,
      meta: { className: "w-12" },
      cell: ({ row }) => <InvitationActions invitation={row.original} onLink={onLink} onRevoke={onRevoke} />,
    });
  }

  return columns;
}

function InvitationsEmpty() {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <MailPlusIcon />
        </EmptyMedia>
        <EmptyTitle>No pending invitations</EmptyTitle>
        <EmptyDescription>Everyone you&apos;ve invited has accepted, or nobody has been invited yet.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <InviteUserButton />
      </EmptyContent>
    </Empty>
  );
}

export function InvitationsTable() {
  const utils = trpc.useUtils();
  const invitations = trpc.invitations.list.useQuery();
  const { allowed: canManage } = usePermission("users.manage");

  const [link, setLink] = useState<string | null>(null);
  const [revoking, setRevoking] = useState<Invitation | null>(null);

  const revoke = trpc.invitations.revoke.useMutation({
    onSuccess: async () => {
      await utils.invitations.list.invalidate();
      toast.success(`Cancelled the invitation for ${revoking?.email}`);
      setRevoking(null);
    },
    onError: (error) => toast.error(getErrorMessage(error, "Could not cancel the invitation")),
  });

  const columns = useMemo(() => buildColumns(canManage, setLink, setRevoking), [canManage]);

  if (invitations.error) {
    return <ErrorAlert error={invitations.error} />;
  }

  if (invitations.data?.length === 0) {
    return <InvitationsEmpty />;
  }

  return (
    <>
      <DataTable
        columns={columns}
        data={invitations.data}
        isLoading={invitations.isPending}
        searchPlaceholder="Search by username, email or status…"
      />

      <InvitationLinkDialog
        url={link}
        title="New invitation link"
        description="Links sent or copied before no longer work. This one works once and expires in 7 days."
        onClose={() => setLink(null)}
      />

      <AlertDialog open={revoking !== null} onOpenChange={(open) => !open && setRevoking(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel this invitation?</AlertDialogTitle>
            <AlertDialogDescription>
              The link sent to {revoking?.email} stops working. You can invite them again later.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={revoke.isPending}
              onClick={() => revoking && revoke.mutate({ id: revoking.id })}
            >
              {revoke.isPending && <Spinner />}
              Cancel invitation
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
