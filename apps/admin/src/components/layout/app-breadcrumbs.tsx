"use client";

import { Fragment } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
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

type Crumb = { label: string; href: string };

function useBreadcrumbs(): Crumb[] {
  const pathname = usePathname();
  const { slug, tournament } = useCurrentTournament();
  const segments = pathname.split("/").filter(Boolean);

  if (segments.length === 0) {
    return [{ label: "Overview", href: "/" }];
  }

  return segments.map((segment, index) => ({
    label:
      segment === slug
        ? (tournament.data?.name ?? slug)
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
