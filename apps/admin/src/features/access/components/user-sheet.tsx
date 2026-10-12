"use client";

import { UserAvatar } from "@/components/shared/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { RoleBadge } from "./role-badge";
import type { RouterOutputs } from "@/trpc/types";

export type UserRow = RouterOutputs["users"]["list"][number];

type UserSheetProps = {
  user: UserRow | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function UserSheet({ user, open, onOpenChange }: UserSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-md">
        {user && (
          <>
            <SheetHeader className="flex-row items-center gap-3">
              <UserAvatar user={user} className="size-12" />
              <div className="grid gap-0.5">
                <SheetTitle>{user.name}</SheetTitle>
                <SheetDescription>{user.email}</SheetDescription>
              </div>
            </SheetHeader>

            <div className="space-y-6 overflow-y-auto px-4 pb-4">
              <Section title="Overview">
                <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
                  <dt className="text-muted-foreground">User ID</dt>
                  <dd className="truncate font-mono text-xs leading-5">{user.id}</dd>
                  <dt className="text-muted-foreground">Email</dt>
                  <dd className="truncate">{user.email}</dd>
                </dl>
              </Section>

              <Separator />

              <Section title="Roles">
                {user.roles.length === 0 ? (
                  <p className="text-muted-foreground">No roles assigned.</p>
                ) : (
                  <ul className="space-y-2">
                    {user.roles.map((role) => (
                      <li key={role.assignmentId} className="flex items-center justify-between gap-3">
                        <RoleBadge role={role} />
                        <Badge variant={role.tournament ? "outline" : "secondary"}>
                          {role.tournament ? role.tournament.name : "Instance"}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </Section>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h3 className="font-heading text-xs font-semibold tracking-wide text-muted-foreground uppercase">{title}</h3>
      {children}
    </section>
  );
}
