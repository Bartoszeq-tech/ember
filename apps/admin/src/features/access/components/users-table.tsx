"use client";

import { ErrorAlert } from "@/components/shared/error-alert";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { trpc } from "@/trpc/client";

export function UsersTable() {
  const users = trpc.users.list.useQuery();

  if (users.error) {
    return <ErrorAlert error={users.error} />;
  }

  return (
    <Card className="py-0">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="pl-5">User</TableHead>
            <TableHead className="pr-5">Roles</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.isPending
            ? Array.from({ length: 3 }, (_, index) => (
                <TableRow key={index}>
                  <TableCell className="pl-5">
                    <div className="flex items-center gap-3">
                      <Skeleton className="size-8 rounded-lg" />
                      <div className="space-y-1.5">
                        <Skeleton className="h-3.5 w-28" />
                        <Skeleton className="h-3 w-40" />
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="pr-5">
                    <Skeleton className="h-5 w-20" />
                  </TableCell>
                </TableRow>
              ))
            : users.data.map((user) => (
                <TableRow key={user.id}>
                  <TableCell className="pl-5">
                    <div className="flex items-center gap-3">
                      <UserAvatar user={user} />
                      <div className="grid leading-tight">
                        <span className="font-medium">{user.name}</span>
                        <span className="text-xs text-muted-foreground">{user.email}</span>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="pr-5 whitespace-normal">
                    <div className="flex flex-wrap gap-1.5">
                      {user.roles.length === 0 && <span className="text-sm text-muted-foreground">No roles</span>}
                      {user.roles.map((role) => (
                        <Badge key={role.assignmentId} variant={role.tournament ? "outline" : "secondary"}>
                          {role.name}
                          <span className="text-muted-foreground">
                            · {role.tournament ? role.tournament.name : "Instance"}
                          </span>
                        </Badge>
                      ))}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
        </TableBody>
      </Table>
    </Card>
  );
}
