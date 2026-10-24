"use client";

import Link from "next/link";
import { LockIcon } from "lucide-react";
import { ErrorAlert } from "@/components/shared/error-alert";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { homeRoute } from "@/lib/auth/routes";
import { usePermissions } from "../hooks/use-permissions";

function AccessDenied() {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <LockIcon />
        </EmptyMedia>
        <EmptyTitle>Access denied</EmptyTitle>
        <EmptyDescription>You don&apos;t have permission to view this page. Ask an administrator for access.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button nativeButton={false} render={<Link href={homeRoute} />}>
          Go to overview
        </Button>
      </EmptyContent>
    </Empty>
  );
}

type RequirePermissionProps = {
  permission: string;
  tournamentId?: string;
  children: React.ReactNode;
};

export function RequirePermission({ permission, tournamentId, children }: RequirePermissionProps) {
  const { can, isLoading, error } = usePermissions();

  if (isLoading) {
    return null;
  }
  if (error) {
    return <ErrorAlert error={error} />;
  }
  if (!can(permission, tournamentId)) {
    return <AccessDenied />;
  }
  return children;
}
