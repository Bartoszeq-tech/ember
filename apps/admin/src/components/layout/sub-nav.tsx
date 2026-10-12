"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { isNavItemActive, type SubNavItem } from "@/config/navigation";
import { cn } from "@/lib/utils";

const itemClassName =
  "flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [&_svg]:size-4 [&_svg]:shrink-0";

// Section navigation (account, a user's pages): horizontal tab strip on small screens, vertical sub-sidebar from lg up
export function SubNav({ label, items }: { label: string; items: SubNavItem[] }) {
  const pathname = usePathname();

  return (
    <nav aria-label={label} className="-mx-1 overflow-x-auto px-1 lg:mx-0 lg:overflow-visible lg:px-0">
      <ul className="flex gap-1 border-b pb-2 lg:flex-col lg:border-b-0 lg:pb-0">
        {items.map((item) => {
          if (item.comingSoon) {
            return (
              <li key={item.href}>
                <span aria-disabled className={cn(itemClassName, "cursor-not-allowed text-muted-foreground/60")}>
                  <item.icon />
                  {item.title}
                  <Badge variant="outline" className="ml-auto text-[0.625rem] text-muted-foreground">
                    Soon
                  </Badge>
                </span>
              </li>
            );
          }

          const active = isNavItemActive(pathname, item);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  itemClassName,
                  active
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                )}
              >
                <item.icon />
                {item.title}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
