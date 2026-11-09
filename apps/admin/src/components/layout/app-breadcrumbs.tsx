"use client";

import { Fragment } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { objectIdPattern } from "@anymatch/contracts";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { segmentLabels } from "@/config/navigation";
import { useCurrentTournament } from "@/features/tournaments/hooks/use-current-tournament";
import { trpc } from "@/trpc/client";

type Crumb = { label: string; href: string };

// Role pages are addressed by id, so show the role's name instead (shares the editor's cached query)
function useRoleName(segments: string[]) {
  const roleId = segments[0] === "roles" && objectIdPattern.test(segments[1] ?? "") ? segments[1] : undefined;
  const role = trpc.roles.byId.useQuery({ id: roleId ?? "" }, { enabled: roleId !== undefined, retry: false });
  return roleId ? { id: roleId, name: role.data?.name ?? "Role" } : null;
}

// Same for user pages (shares the user layout's cached query)
function useUserName(segments: string[]) {
  const userId = segments[0] === "users" && segments[1] && !(segments[1] in segmentLabels) ? segments[1] : undefined;
  const user = trpc.users.byId.useQuery({ id: userId ?? "" }, { enabled: userId !== undefined, retry: false });
  return userId ? { id: userId, name: user.data?.name ?? "User" } : null;
}

function useBreadcrumbs(): Crumb[] {
  const pathname = usePathname();
  const { id: tournamentId, tournament } = useCurrentTournament();
  const segments = pathname.split("/").filter(Boolean);
  const role = useRoleName(segments);
  const user = useUserName(segments);

  if (segments.length === 0) {
    return [{ label: "Overview", href: "/" }];
  }

  return segments.map((segment, index) => ({
    label:
      index === 1 && segment === tournamentId
        ? (tournament.data?.name ?? "Tournament")
        : segment === role?.id
          ? role.name
          : index === 1 && segment === user?.id
            ? user.name
            : (segmentLabels[segment] ?? decodeURIComponent(segment)),
    href: `/${segments.slice(0, index + 1).join("/")}`,
  }));
}

export function AppBreadcrumbs() {
  const crumbs = useBreadcrumbs();

  return (
    <Breadcrumb>
      <BreadcrumbList>
        {crumbs.map((crumb, index) => {
          const isLast = index === crumbs.length - 1;
          return (
            <Fragment key={crumb.href}>
              {index > 0 && <BreadcrumbSeparator className="hidden md:block" />}
              <BreadcrumbItem className={isLast ? undefined : "hidden md:block"}>
                {isLast ? (
                  <BreadcrumbPage>{crumb.label}</BreadcrumbPage>
                ) : (
                  <BreadcrumbLink render={<Link href={crumb.href} />}>{crumb.label}</BreadcrumbLink>
                )}
              </BreadcrumbItem>
            </Fragment>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
